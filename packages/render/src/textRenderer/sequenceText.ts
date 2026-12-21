import type { GraphIR } from '@graph-ir/core';
import type { CandidateSequenceItemSyntax } from '@coral-viz/language';
import type { InstalledDocument028 } from '../installedDocument028.js';
import type { SequenceGraph } from '../sequence.js';
import { getEndpointGlyph029 } from '../characterEndpoint029.js';
import { box, key, wrap, type Settings } from './format.js';
import { TextRenderError, unfit, type Band, type Frame, type TextScene } from './types.js';

interface Event {
  id: string;
  frames: Frame[];
  note?: string;
  activationMarker?: string;
  missingEnd?: { kind: 'lost' | 'found'; participantId: string; label?: string };
}
function attachFlatActivationsAndNotes(events: Event[], interaction: NonNullable<GraphIR['interaction']>, cfg: Settings): Event[] {
  const msgPos = new Map(interaction.messageOrder.map((id, i) => [id, i]));
  const activationSpans = (interaction.activations ?? []).map(a => {
    const s = msgPos.get(a.startMessageId) ?? -1;
    const e = msgPos.get(a.endMessageId) ?? -1;
    return {
      id: `act-${a.id}`,
      participantId: a.participantId,
      start: Math.min(s, e),
      end: Math.max(s, e),
    };
  }).filter(a => a.start >= 0 && a.end >= 0);
  const result: Event[] = [];
  for (const event of events) {
    const index = event.note === undefined ? msgPos.get(event.id) : undefined;
    if (index !== undefined) {
      for (const a of activationSpans) {
        if (a.start === index) {
          result.push({
            id: `${a.id}-start`,
            frames: [...event.frames],
            activationMarker: cfg.encode(`[activate ${a.participantId}]`),
          });
        }
      }
    }
    result.push(event);
    if (index !== undefined) {
      for (let k = activationSpans.length - 1; k >= 0; k -= 1) {
        const a = activationSpans[k]!;
        if (a.end === index) {
          result.push({
            id: `${a.id}-end`,
            frames: [...event.frames],
            activationMarker: cfg.encode(`[deactivate ${a.participantId}]`),
          });
        }
      }
    }
  }
  for (const note of interaction.notes ?? []) {
    const anchor = result.findIndex(e => note.messageIds?.includes(e.id));
    result.splice(anchor < 0 ? result.length : anchor + 1, 0, {
      id: note.id, frames: [], note: cfg.encode(note.text),
    });
  }
  return result;
}

function sequenceEvents(graph: GraphIR, cfg: Settings, doc?: InstalledDocument028): Event[] {
  const interaction = graph.interaction!;
  const seqGraph = graph as SequenceGraph;
  if (!doc && seqGraph.sourceTimeline028) {
    const tl = seqGraph.sourceTimeline028;
    const fragmentsById = new Map((tl.fragments ?? []).map(f => [f.id, f]));
    const regionsById = new Map((tl.regions ?? []).map(r => [r.id, r]));
    const notesById = new Map((tl.notes ?? []).map(n => [n.id, n]));
    const activationsById = new Map((tl.activations ?? []).map(a => [a.id, a]));
    const events: Event[] = [];
    const openFrames: Frame[] = [];
    const walk = (items: typeof tl.items) => {
      for (const item of items) {
        if (item.kind === 'message') {
          events.push({ id: item.id, frames: [...openFrames] });
        } else if (item.kind === 'note') {
          const note = notesById.get(item.id);
          if (note) {
            const targets = note.participantIds?.length ? ` (${note.participantIds.join(', ')})` : '';
            events.push({ id: note.id, frames: [...openFrames], note: cfg.encode(`Note${targets}: ${note.text}`) });
          }
        } else if (item.kind === 'activation-start') {
          const act = activationsById.get(item.id);
          if (act) {
            events.push({
              id: `act-${act.id}-start`,
              frames: [...openFrames],
              activationMarker: cfg.encode(`[activate ${act.participantId}]`),
            });
          }
        } else if (item.kind === 'activation-end') {
          const act = activationsById.get(item.id);
          if (act) {
            events.push({
              id: `act-${act.id}-end`,
              frames: [...openFrames],
              activationMarker: cfg.encode(`[deactivate ${act.participantId}]`),
            });
          }
        } else if (item.kind === 'region') {
          const region = regionsById.get(item.id);
          if (region) {
            const frame = { id: `reg-${region.id}`, title: cfg.encode(region.label ?? 'region') };
            openFrames.push(frame);
            walk(region.items);
            const idx = openFrames.lastIndexOf(frame);
            if (idx >= 0) openFrames.splice(idx, 1);
          }
        } else if (item.kind === 'fragment') {
          const frag = fragmentsById.get(item.id);
          if (frag) frag.operands.forEach((op, i) => {
            const title = cfg.encode((i ? 'else' : frag.kind) + (op.guard?.text ? ` [${op.guard.text}]` : ''));
            const frame = { id: op.id, title };
            openFrames.push(frame);
            walk(op.items);
            const idx = openFrames.lastIndexOf(frame);
            if (idx >= 0) openFrames.splice(idx, 1);
          });
        }
      }
    };
    walk(tl.items);
    return events;
  }
  if (!doc && seqGraph.recursiveFragments028) {
    const tree = seqGraph.recursiveFragments028;
    const fragmentsById = new Map(tree.fragments.map(f => [f.id, f]));
    const events: Event[] = [];
    const walkTree = (items: typeof tree.items, frames: Frame[]) => {
      for (const item of items) {
        if (item.kind === 'message') {
          events.push({ id: item.id, frames });
        } else {
          const frag = fragmentsById.get(item.id);
          if (frag) frag.operands.forEach((op, i) => {
            const title = cfg.encode((i ? 'else' : frag.kind) + (op.guard ? ` [${op.guard}]` : ''));
            walkTree(op.items, [...frames, { id: op.id, title }]);
          });
        }
      }
    };
    walkTree(tree.items, []);
    return attachFlatActivationsAndNotes(events, interaction, cfg);
  }
  if (!doc) {
    const events: Event[] = interaction.messageOrder.map(id => ({
      id,
      frames: (interaction.fragments ?? []).flatMap(f =>
        f.operands.flatMap((o, idx) => o.messageIds.includes(id)
          ? [{ id: o.id, title: cfg.encode((idx > 0 ? 'else' : f.kind) + (o.guard?.text ? ` [${o.guard.text}]` : '')) }]
          : [])),
    }));
    return attachFlatActivationsAndNotes(events, interaction, cfg);
  }
  // The saved-source tree also covers nested operands, activations and notes,
  // which are absent from the parser's compatibility interaction projection.
  const events: Event[] = [], visited = new Set<CandidateSequenceItemSyntax>();
  const edgeIds = new Map(
    doc.syntax.statements
      .filter(s => s.kind === 'edge' && s.source.raw !== '*' && s.target.raw !== '*')
      .map((s, i) => [s, graph.edges[i]?.id]),
  );
  function visit(item: CandidateSequenceItemSyntax, frames: Frame[]) {
    if (visited.has(item)) return;
    visited.add(item);
    if (item.kind === 'edge') {
      if (item.source.raw === '*' || item.target.raw === '*') {
        const isFound = item.source.raw === '*';
        events.push({
          id: item.id?.value ?? `missing-${item.source.range.start.offset}`,
          frames,
          missingEnd: {
            kind: isFound ? 'found' : 'lost',
            participantId: isFound ? item.target.value : item.source.value,
            ...(item.label ? { label: item.label.value } : {}),
          },
        });
        return;
      }
      const id = edgeIds.get(item);
      if (!id) throw new TextRenderError('text.sequence.invalid', 'Unresolved sequence message.');
      events.push({ id, frames });
    } else if (item.kind === 'note') {
      events.push({ id: 'note-' + item.noteKeyword.range.start.offset, frames,
        note: cfg.encode('Note (' + item.targets.map(t => t.value).join(', ') + '): ' + item.text.value) });
    } else if (item.kind === 'fragment') {
      item.operands.forEach((operand, i) => {
        const frame = { id: `operand-${item.blockOpen.range.start.offset}-${i}`,
          title: cfg.encode((i ? 'else' : item.fragmentKind.value) + (operand.guard ? ` [${operand.guard.value}]` : '')) };
        operand.items.forEach(child => visit(child, [...frames, frame]));
      });
    } else {
      const frame = { id: 'scope-' + item.blockOpen.range.start.offset,
        title: cfg.encode(item.kind === 'activation' ? 'activate ' + item.participant.value : item.label?.value ?? 'region') };
      item.items.forEach(child => visit(child, [...frames, frame]));
    }
  }
  for (const s of doc.syntax.statements) if (s.kind === 'fragment' || s.kind === 'edge' || s.kind === 'note' ||
    s.kind === 'activation' || s.kind === 'region') visit(s, []);
  return events;
}

export function sequenceScene(graph: GraphIR, cfg: Settings, doc?: InstalledDocument028): TextScene {
  const interaction = graph.interaction;
  if (!interaction) throw new TextRenderError('text.sequence.invalid', 'Missing sequence interaction.');
  const events = sequenceEvents(graph, cfg, doc);
  const depth = Math.max(0, ...events.map(e => e.frames.length));
  const available = cfg.width - 4 * depth, participants = interaction.participantOrder;
  const nodes = new Map(graph.nodes.map(n => [n.id, n]));
  const names = participants.map(id => {
    const node = nodes.get(interaction.participants.find(p => p.id === id)?.nodeId ?? id);
    return cfg.encode(node?.label ?? id);
  });
  const count = participants.length;
  if (!count) throw new TextRenderError('text.sequence.invalid', 'Missing sequence participants.');
  const cell = Math.floor(available / count);
  const legends: string[] = [];
  const headers = names.map((name, i) => {
    const full = names.indexOf(name) === names.lastIndexOf(name) ? name : `[${cfg.encode(participants[i])}] ${name}`;
    if (full.length + 3 <= cell) return full;
    const ref = key(i);
    if (cfg.legend === 'none' || cell < ref.length + 1) unfit(participants[i], count * (ref.length + 1) + depth * 4, 'participant headers cannot fit');
    legends.push(...wrap(`[${ref}] ${full}`, cfg.width, participants[i]));
    return ref;
  });
  const lane = (i: number) => Math.floor(cell / 2) + i * cell;
  const headerRows = ['', '', ''];
  headers.forEach((label, i) => {
    const shaped = cell >= label.length + 3 ? [cfg.glyph.tl + cfg.glyph.h.repeat(label.length) + cfg.glyph.tr,
      cfg.glyph.v + label + cfg.glyph.v, cfg.glyph.bl + cfg.glyph.h.repeat(label.length) + cfg.glyph.br] : ['', label, cfg.glyph.v];
    shaped.forEach((s, r) => { headerRows[r] = headerRows[r].padEnd(lane(i) - Math.floor(s.length / 2)) + s; });
  });
  const repeated = headerRows.map(r => ' '.repeat(depth * 2) + r.trimEnd());
  const bands: Band[] = [];
  const edges = new Map(graph.edges.map(e => [e.id, e]));
  const messages = new Map(interaction.messages.flatMap(m => [[m.id, m], [m.edgeId, m]] as const));
  const seqGraph = graph as SequenceGraph;
  const missingMessages = new Map(
    (seqGraph.sourceTimeline028?.messages ?? [])
      .filter((m): m is Extract<typeof m, { kind: 'lost' | 'found' }> => m.kind === 'lost' || m.kind === 'found')
      .map((m) => [m.id, m] as const),
  );
  const dotGlyph = cfg.charset === 'ascii' ? 'o' : '●';
  let ordinal = 0;
  for (const event of events) {
    const rows: string[] = [], notes: string[] = [];
    const pad = ' '.repeat((depth - event.frames.length) * 2);
    const missingFromTimeline = missingMessages.get(event.id);
    const missing = event.missingEnd ?? (missingFromTimeline
      ? (missingFromTimeline.kind === 'lost'
        ? { kind: 'lost' as const, participantId: missingFromTimeline.senderParticipantId, ...(missingFromTimeline.label ? { label: missingFromTimeline.label } : {}) }
        : { kind: 'found' as const, participantId: missingFromTimeline.receiverParticipantId, ...(missingFromTimeline.label ? { label: missingFromTimeline.label } : {}) })
      : undefined);
    if (event.note !== undefined) rows.push(...box(wrap(event.note, available - 4, event.id), cfg));
    else if (event.activationMarker !== undefined) {
      rows.push(...wrap(event.activationMarker, available, event.id));
    } else if (missing) {
      const pIdx = participants.indexOf(missing.participantId);
      if (pIdx < 0) throw new TextRenderError('text.sequence.invalid', 'Unknown participant.', event.id);
      const laneX = lane(pIdx);
      const line = Array<string>(available).fill(' ');
      participants.forEach((_, i) => { line[lane(i)] = cfg.glyph.v; });
      if (missing.label) {
        const label = cfg.encode(missing.label);
        let labels = wrap(label, available, event.id);
        if (labels.length > (cfg.density === 'compact' ? 3 : 5)) {
          if (cfg.legend === 'none') unfit(event.id, label.length, 'message label requires a legend');
          const ref = `[${++ordinal}]`;
          notes.push(...wrap(ref + ' ' + label, cfg.width, event.id));
          labels = [ref];
        }
        const anchorLeft = missing.kind === 'found' ? Math.max(0, laneX - 6) : Math.min(available - 1, laneX + 1);
        for (const text of labels) {
          const row = [...line];
          const left = Math.max(0, Math.min(anchorLeft, available - text.length));
          row.splice(left, text.length, ...text);
          rows.push(row.join('').trimEnd());
        }
      }
      if (missing.kind === 'found') {
        const dotX = Math.max(0, laneX - 5);
        if (laneX > dotX) {
          line[dotX] = dotGlyph;
          for (let x = dotX + 1; x < laneX - 1; x += 1) line[x] = cfg.glyph.h;
          if (laneX - 1 > dotX) line[laneX - 1] = cfg.glyph.right;
        } else {
          line[0] = dotGlyph;
        }
      } else {
        const dotX = Math.min(available - 1, laneX + 5);
        if (dotX > laneX) {
          for (let x = laneX + 1; x < dotX - 1; x += 1) line[x] = cfg.glyph.h;
          if (dotX - 1 > laneX) line[dotX - 1] = cfg.glyph.right;
          line[dotX] = dotGlyph;
        } else {
          line[available - 1] = dotGlyph;
        }
      }
      rows.push(line.join('').trimEnd());
    } else {
      const msg = messages.get(event.id), edge = edges.get(msg?.edgeId ?? event.id);
      if (!msg || !edge) throw new TextRenderError('text.sequence.invalid', 'Missing message or edge.', event.id);
      const a = participants.indexOf(msg.sourceParticipantId), b = participants.indexOf(msg.targetParticipantId);
      if (a < 0 || b < 0) throw new TextRenderError('text.sequence.invalid', 'Unknown participant.', event.id);
      const start = lane(a), end = lane(b), lo = Math.min(start, end), hi = Math.max(start, end);
      const line = Array<string>(available).fill(' ');
      participants.forEach((_, i) => { line[lane(i)] = cfg.glyph.v; });
      const label = cfg.encode(edge.label ?? edge.id);
      let labels = wrap(label, available, edge.id);
      if (labels.length > (cfg.density === 'compact' ? 3 : 5)) {
        if (cfg.legend === 'none') unfit(edge.id, label.length, 'message label requires a legend');
        const ref = `[${++ordinal}]`;
        notes.push(...wrap(ref + ' ' + label, cfg.width, edge.id)); labels = [ref];
      }
      for (const text of labels) {
        const row = [...line], left = Math.min(lo + 1, available - text.length);
        row.splice(left, text.length, ...text); rows.push(row.join('').trimEnd());
      }
      for (let x = lo + 1; x < hi; x++) line[x] = msg.kind === 'return' ? '.' : cfg.glyph.h;
      if (a === b) {
        const self = start + 3 < available ? '|' + cfg.glyph.h + '+' : '+' + cfg.glyph.h + '|';
        line.splice(Math.min(start, available - 3), 3, ...self);
        rows.push(line.join('').trimEnd());
      }
      line[end] = msg.kind === 'synchronous' ? (a <= b ? '>' : '<') : a <= b ? cfg.glyph.right : cfg.glyph.left;
      if (cfg.charset === 'monotrue-v1') line[end] = getEndpointGlyph029(msg.kind === 'synchronous' ? 'triangle_filled' : 'arrow_open', a <= b ? 1 : -1, 0);
      else if (msg.kind === 'synchronous' && hi > lo + 1) line[end + (a < b ? -1 : 1)] = line[end];
      rows.push(line.join('').trimEnd());
    }
    bands.push({ id: event.id, frames: event.frames, rows: rows.map(r => pad + r), notes });
  }
  // Participant keys apply to every page. Put their definitions in the
  // document once as independent, breakable legend rows.
  legends.forEach((row, i) => bands.push({ id: `participant-legend-${i}`, rows: [row], frames: [], notes: [] }));
  return { title: cfg.encode(graph.name ?? 'Sequence'), repeated, bands, edges: [] };
}
