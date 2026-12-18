import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSystemInstruction,
  deriveConversationTitle,
  extractCitationsFromSteps,
  extractThoughtSummaryFromSteps,
  filterConversations,
  formatBytes,
  validateAttachmentCandidate,
} from './chatLogic';
import type { Conversation } from '../types/chat';

test('buildSystemInstruction builds unified Hugged Day persona with custom instructions', () => {
  const base = buildSystemInstruction(false);
  assert.match(base, /Hugged Day/i);
  assert.match(base, /abraço do dia/i);
  assert.doesNotMatch(base, /ChatGPT|Grok|Gemini/i);

  const withWeb = buildSystemInstruction(true, 'Fale sobre desenhos fofos.');
  assert.match(withWeb, /informações da web/i);
  assert.match(withWeb, /Fale sobre desenhos fofos\./);
});

test('deriveConversationTitle trims whitespace and avoids mid-word truncation', () => {
  assert.equal(deriveConversationTitle('   '), 'Nova conversa');
  assert.equal(deriveConversationTitle('Qual a capital do Brasil?'), 'Qual a capital do Brasil?');

  const longTitle = deriveConversationTitle(
    'Explique detalhadamente como funcionam transformadores em modelos de linguagem modernos'
  );
  assert.ok(longTitle.endsWith('…'));
  assert.ok(longTitle.length <= 48);
  assert.ok(!longTitle.includes('linguagem'));
});

test('filterConversations matches both title and message content case-insensitively', () => {
  const convs: Conversation[] = [
    {
      id: '1',
      title: 'Arquitetura Backend',
      createdAt: 1,
      updatedAt: 1,
      mode: 'hugged',
      thinkingDepth: 'low',
      webSearch: false,
      messages: [
        { id: 'm1', role: 'user', content: 'Como usar Express com SSE?', createdAt: 1 },
      ],
    },
    {
      id: '2',
      title: 'Receita de Café',
      createdAt: 2,
      updatedAt: 2,
      mode: 'hugged',
      thinkingDepth: 'low',
      webSearch: false,
      messages: [
        { id: 'm2', role: 'user', content: 'Qual a melhor moagem para V60?', createdAt: 2 },
      ],
    },
  ];

  assert.equal(filterConversations(convs, '').length, 2);
  assert.deepEqual(
    filterConversations(convs, 'v60').map((c) => c.id),
    ['2']
  );
  assert.deepEqual(
    filterConversations(convs, 'arquitetura').map((c) => c.id),
    ['1']
  );
  assert.equal(filterConversations(convs, 'inexistente').length, 0);
});

test('extractCitationsFromSteps deduplicates URLs safely', () => {
  const steps = [
    {
      type: 'model_output',
      content: [
        {
          type: 'text',
          text: 'Texto com fontes.',
          annotations: [
            { type: 'url_citation', url: 'https://example.com/a', title: 'Fonte A' },
            { type: 'url_citation', url: 'https://example.com/a', title: 'Fonte A duplicada' },
            { type: 'url_citation', url: 'https://example.com/b', title: 'Fonte B' },
          ],
        },
      ],
    },
  ];

  const sources = extractCitationsFromSteps(steps);
  assert.equal(sources.length, 2);
  assert.deepEqual(sources[0], { url: 'https://example.com/a', title: 'Fonte A' });
  assert.deepEqual(sources[1], { url: 'https://example.com/b', title: 'Fonte B' });
});

test('extractThoughtSummaryFromSteps joins text blocks and ignores non-text blocks', () => {
  const steps = [
    {
      type: 'thought',
      summary: [
        { type: 'text', text: 'Analisando pergunta. ' },
        { type: 'image', data: 'abc' },
        { type: 'text', text: 'Organizando resposta.' },
      ],
    },
  ];
  assert.equal(
    extractThoughtSummaryFromSteps(steps),
    'Analisando pergunta. Organizando resposta.'
  );
});

test('validateAttachmentCandidate enforces size and MIME constraints', () => {
  assert.deepEqual(validateAttachmentCandidate('image/png', 1024, 'foto.png'), {
    valid: true,
    kind: 'image',
  });
  assert.deepEqual(validateAttachmentCandidate('application/pdf', 2048, 'doc.pdf'), {
    valid: true,
    kind: 'document',
  });
  assert.deepEqual(validateAttachmentCandidate('', 512, 'script.ts'), {
    valid: true,
    kind: 'text',
  });

  const tooBig = validateAttachmentCandidate('image/png', 10 * 1024 * 1024, 'grande.png');
  assert.equal(tooBig.valid, false);

  const unsupported = validateAttachmentCandidate('application/zip', 500, 'archive.zip');
  assert.equal(unsupported.valid, false);

  assert.equal(formatBytes(1536), '1.5 KB');
});
