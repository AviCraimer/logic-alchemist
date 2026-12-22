/**
 * Small Pratt-style parser for level files and tests.
 *
 * Syntax (ASCII or Unicode):
 *   colour(citrine, yellow)   shine(citrine)   P        atoms (lower/upper identifiers)
 *   @gold                                               alchemical sign (unknown)
 *   #  ⊥                                                bottom
 *   ~A  ¬A  !A                                          not
 *   A & B   A ∧ B                                       and
 *   A | B   A ∨ B                                       or
 *   A -> B  A → B   (right-assoc)                       imp
 *   A <-> B A ↔ B                                       iff
 *   ∀x A   forall x A                                   for every stone x (Opus 9; binds as tightly as ¬)
 *   ∃x A   exists x A                                   for some stone x (Opus 11; the same)
 * Precedence (loosest first): ↔, →, ∨, ∧, ¬.
 */
import type { Formula } from './formula';

type Tok =
  | { t: 'id'; v: string }
  | { t: 'sign'; v: string }
  | { t: 'all' | 'ex'; v: string }
  | { t: 'op'; v: 'and' | 'or' | 'imp' | 'iff' | 'not' | 'bot' | '(' | ')' | ',' };

export class ParseError extends Error {}

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const two = (s: string) => src.startsWith(s, i);
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) {
      i++;
    } else if (two('<->')) {
      out.push({ t: 'op', v: 'iff' });
      i += 3;
    } else if (two('->')) {
      out.push({ t: 'op', v: 'imp' });
      i += 2;
    } else if (c === '↔') {
      out.push({ t: 'op', v: 'iff' });
      i++;
    } else if (c === '→') {
      out.push({ t: 'op', v: 'imp' });
      i++;
    } else if (c === '&' || c === '∧') {
      out.push({ t: 'op', v: 'and' });
      i++;
    } else if (c === '|' || c === '∨') {
      out.push({ t: 'op', v: 'or' });
      i++;
    } else if (c === '~' || c === '¬' || c === '!') {
      out.push({ t: 'op', v: 'not' });
      i++;
    } else if (c === '#' || c === '⊥') {
      out.push({ t: 'op', v: 'bot' });
      i++;
    } else if (c === '(' || c === ')' || c === ',') {
      out.push({ t: 'op', v: c });
      i++;
    } else if (c === '∀' || c === '∃' || /^(?:forall|exists)\s/.test(src.slice(i))) {
      const m = /^(?:∀|∃|forall\s+|exists\s+)\s*([a-z])\b/.exec(src.slice(i));
      if (!m) throw new ParseError(`bad quantifier at ${i}`);
      out.push({ t: c === '∃' || c === 'e' ? 'ex' : 'all', v: m[1]! });
      i += m[0].length;
    } else if (c === '@') {
      const m = /^@([A-Za-z_][A-Za-z0-9_]*)/.exec(src.slice(i));
      if (!m) throw new ParseError(`bad sign at ${i}`);
      out.push({ t: 'sign', v: m[1]! });
      i += m[0].length;
    } else {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
      if (!m) throw new ParseError(`unexpected '${c}' at ${i}`);
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
    }
  }
  return out;
}

export function parse(src: string): Formula {
  const toks = lex(src);
  let pos = 0;
  const peek = () => toks[pos];
  const isOp = (v: string) => {
    const t = peek();
    return t?.t === 'op' && t.v === v;
  };
  const expect = (v: string) => {
    if (!isOp(v)) throw new ParseError(`expected '${v}' in "${src}"`);
    pos++;
  };

  const unary = (): Formula => {
    const t = peek();
    if (!t) throw new ParseError(`unexpected end of "${src}"`);
    if (t.t === 'op' && t.v === 'not') {
      pos++;
      return { kind: 'not', arg: unary() };
    }
    if (t.t === 'all' || t.t === 'ex') {
      pos++;
      return { kind: t.t, v: t.v, body: unary() };
    }
    if (t.t === 'op' && t.v === 'bot') {
      pos++;
      return { kind: 'bot' };
    }
    if (t.t === 'op' && t.v === '(') {
      pos++;
      const f = iffLevel();
      expect(')');
      return f;
    }
    if (t.t === 'sign') {
      pos++;
      return { kind: 'sign', key: t.v };
    }
    if (t.t === 'id') {
      pos++;
      const args: string[] = [];
      if (isOp('(')) {
        pos++;
        for (;;) {
          const a = peek();
          if (a?.t !== 'id') throw new ParseError(`expected argument in "${src}"`);
          args.push(a.v);
          pos++;
          if (isOp(',')) {
            pos++;
            continue;
          }
          expect(')');
          break;
        }
      }
      return { kind: 'atom', pred: t.v, args };
    }
    throw new ParseError(`unexpected token in "${src}"`);
  };
  const andLevel = (): Formula => {
    let f = unary();
    while (isOp('and')) {
      pos++;
      f = { kind: 'and', left: f, right: unary() };
    }
    return f;
  };
  const orLevel = (): Formula => {
    let f = andLevel();
    while (isOp('or')) {
      pos++;
      f = { kind: 'or', left: f, right: andLevel() };
    }
    return f;
  };
  const impLevel = (): Formula => {
    const f = orLevel();
    if (isOp('imp')) {
      pos++;
      return { kind: 'imp', left: f, right: impLevel() };
    }
    return f;
  };
  function iffLevel(): Formula {
    let f = impLevel();
    while (isOp('iff')) {
      pos++;
      f = { kind: 'iff', left: f, right: impLevel() };
    }
    return f;
  }

  const f = iffLevel();
  if (pos !== toks.length) throw new ParseError(`trailing input in "${src}"`);
  return f;
}
