/**
 * KasbonTracker - Smart Parser (parser.js)
 * Parses flexible Indonesian informal currency strings, math expressions,
 * and itemized notes into calculated totals and structured items.
 */

// Format number to Indonesian Rupiah string: e.g. Rp 137.000 or -Rp 97.000
function formatRupiah(amount, withPrefix = true) {
  if (amount === null || amount === undefined || isNaN(amount)) return withPrefix ? 'Rp 0' : '0';
  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));
  const formatted = absAmount.toLocaleString('id-ID');
  if (!withPrefix) return (isNegative ? '-' : '') + formatted;
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

// Short rupiah format (e.g., 15k, 137rb, 1.5jt)
function formatShortRupiah(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return '0';
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  let str = '';
  if (abs >= 1000000) {
    const val = (abs / 1000000).toFixed(1).replace('.0', '');
    str = `${val}jt`;
  } else if (abs >= 1000) {
    const val = (abs / 1000).toFixed(1).replace('.0', '');
    str = `${val}rb`;
  } else {
    str = abs.toString();
  }
  return isNegative ? `-${str}` : str;
}

/**
 * Safely evaluates a normalized math expression containing numbers, +, -, *, /, (, )
 * Does NOT use eval(). Uses tokenization and Shunting-Yard / AST evaluation.
 */
function safeEvaluateMath(expr) {
  if (!expr || typeof expr !== 'string') return 0;
  const s = expr.replace(/\s+/g, '');
  if (!s) return 0;

  // Tokenize into numbers and operators
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ('+-*/()'.includes(ch)) {
      // Check if unary minus / plus
      const prev = tokens[tokens.length - 1];
      const isUnary = (ch === '-' || ch === '+') && (tokens.length === 0 || ['+', '-', '*', '/', '('].includes(prev));
      if (isUnary) {
        if (ch === '-') {
          tokens.push(0);
          tokens.push('-');
        }
        i++;
      } else {
        tokens.push(ch);
        i++;
      }
    } else if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      tokens.push(parseFloat(numStr) || 0);
    } else {
      i++;
    }
  }

  // Shunting-Yard algorithm
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const output = [];
  const ops = [];

  for (const token of tokens) {
    if (typeof token === 'number') {
      output.push(token);
    } else if (token in precedence) {
      while (
        ops.length > 0 &&
        ops[ops.length - 1] in precedence &&
        precedence[ops[ops.length - 1]] >= precedence[token]
      ) {
        output.push(ops.pop());
      }
      ops.push(token);
    } else if (token === '(') {
      ops.push(token);
    } else if (token === ')') {
      while (ops.length > 0 && ops[ops.length - 1] !== '(') {
        output.push(ops.pop());
      }
      if (ops.length > 0 && ops[ops.length - 1] === '(') {
        ops.pop();
      }
    }
  }

  while (ops.length > 0) {
    const op = ops.pop();
    if (op !== '(' && op !== ')') output.push(op);
  }

  // Evaluate RPN
  const stack = [];
  for (const token of output) {
    if (typeof token === 'number') {
      stack.push(token);
    } else {
      const b = stack.pop() ?? 0;
      const a = stack.pop() ?? 0;
      if (token === '+') stack.push(a + b);
      else if (token === '-') stack.push(a - b);
      else if (token === '*') stack.push(a * b);
      else if (token === '/') stack.push(b !== 0 ? a / b : 0);
    }
  }

  return stack.length > 0 ? Math.round(stack[0]) : 0;
}

/**
 * Normalizes string:
 * - handles "x" or "kali" as "*"
 * - handles "1.5jt", "1,5jt", "2jt", "2juta" -> multiplies by 1,000,000
 * - handles "1.5k", "1,5rb", "15k", "20rb", "20ribu" -> multiplies by 1,000
 */
function normalizeNumericExpression(str) {
  if (!str) return '0';

  let s = str.toLowerCase();

  // Replace multiplication words / symbols
  s = s.replace(/\b(?:kali)\b/gi, '*');
  s = s.replace(/(?<=[0-9a-z\)])\s*[xX]\s*(?=[0-9\(])/gi, ' * ');

  // Convert comma in decimals before suffixes (e.g. 1,5jt -> 1.5jt)
  s = s.replace(/(\d+),(\d+)\s*(jt|juta|rb|ribu|k)\b/gi, '$1.$2$3');

  // Replace 'jt' / 'juta' with evaluated million numbers (e.g. 1.5jt -> 1500000, 2jt -> 2000000)
  s = s.replace(/(\d+(?:\.\d+)?)\s*(?:jt|juta)\b/gi, (match, num) => {
    return String(Math.round(parseFloat(num) * 1000000));
  });

  // Replace 'rb' / 'ribu' / 'k' with evaluated thousand numbers (e.g. 1.5k -> 1500, 20rb -> 20000)
  s = s.replace(/(\d+(?:\.\d+)?)\s*(?:rb|ribu|k)\b/gi, (match, num) => {
    return String(Math.round(parseFloat(num) * 1000));
  });

  return s;
}

/**
 * Helper to separate item name and price expression from a single segment
 */
function extractItemAndPrice(seg) {
  const trimmed = seg.trim();
  if (!trimmed) return { itemName: '', priceRaw: '' };

  // Check if parentheses contain price: e.g. Gorengan (20k) or Teh Manis 5 (25k)
  const parenMatch = trimmed.match(/\(([^)]+)\)/);
  if (parenMatch && /[0-9]/.test(parenMatch[1])) {
    const priceRaw = parenMatch[1];
    const itemName = trimmed.replace(/\([^)]+\)/, '').replace(/[:=]\s*$/, '').trim();
    return { itemName, priceRaw };
  }

  // Check if there is colon/equal separator: e.g. "Gorengan: 20rb" or "Dunhill = 44k"
  const splitColon = trimmed.split(/[:=]/);
  if (splitColon.length === 2 && /[0-9]/.test(splitColon[1])) {
    return {
      itemName: splitColon[0].trim(),
      priceRaw: splitColon[1].trim()
    };
  }

  // Otherwise, match price expression at end of string: e.g. "Gorengan 20rb" or "Teh Manis 15k"
  const match = trimmed.match(/(?:[:=]\s*)?((?:(?:\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)?)\s*[*xX+-]?\s*)+)$/i);
  if (match) {
    const priceRaw = match[1].trim();
    const itemName = trimmed.substring(0, trimmed.length - match[0].length).trim();
    if (itemName) {
      return { itemName, priceRaw };
    }
  }

  return { itemName: trimmed, priceRaw: trimmed };
}

/**
 * Core PRD required function:
 * parseKasbonExpression(inputStr) -> number
 */
function parseKasbonExpression(inputStr) {
  if (!inputStr || typeof inputStr !== 'string') return 0;
  const trimmed = inputStr.trim();
  if (!trimmed) return 0;

  const details = parseKasbonDetails(trimmed);
  return details.total;
}

/**
 * Detailed parser that extracts both the total and structured items/notes.
 */
function parseKasbonDetails(inputStr) {
  if (!inputStr || typeof inputStr !== 'string') {
    return {
      total: 0,
      formattedTotal: 'Rp 0',
      items: [],
      cleanedDescription: '',
      hasTextItems: false,
      isFormula: false
    };
  }

  const raw = inputStr.trim();
  if (!raw) {
    return {
      total: 0,
      formattedTotal: 'Rp 0',
      items: [],
      cleanedDescription: '',
      hasTextItems: false,
      isFormula: false
    };
  }

  // Check if string contains word characters other than currency units and math symbols
  const strippedUnits = raw.toLowerCase()
    .replace(/\d+\s*(?:jt|juta|rb|ribu|k)\b/gi, '')
    .replace(/\b(?:jt|juta|rb|ribu|k|rp|idr|kali|x)\b/gi, '')
    .replace(/[^a-z]/g, '');
  const containsWords = strippedUnits.length >= 2;

  // If it's a pure mathematical expression without item names
  if (!containsWords) {
    const normalized = normalizeNumericExpression(raw);
    const total = safeEvaluateMath(normalized);
    const isFormula = /[+\-*/xX()]/.test(raw);

    return {
      total,
      formattedTotal: formatRupiah(total),
      items: [{
        name: raw,
        amount: total,
        raw
      }],
      cleanedDescription: raw,
      hasTextItems: false,
      isFormula
    };
  }

  // It contains text items, e.g. "Gorengan 20rb + Dunhill 44rb" or "Gorengan (20k) + Dunhill (44k) + Teh Manis 5 (25k)"
  const delimiter = raw.includes('\n') ? '\n' : (raw.includes('+') ? '+' : (raw.includes(';') ? ';' : ','));
  const segments = raw.split(delimiter);
  const items = [];
  let calculatedTotal = 0;

  for (const seg of segments) {
    if (!seg.trim()) continue;

    const { itemName, priceRaw } = extractItemAndPrice(seg);
    const normalizedPrice = normalizeNumericExpression(priceRaw);
    const segAmount = safeEvaluateMath(normalizedPrice);

    items.push({
      name: itemName || seg.trim(),
      amount: segAmount,
      raw: seg.trim()
    });

    calculatedTotal += segAmount;
  }

  if (items.length === 0 || (calculatedTotal === 0 && segments.length <= 1)) {
    const normalized = normalizeNumericExpression(raw);
    calculatedTotal = safeEvaluateMath(normalized);
  }

  const cleanedDescription = items
    .filter(it => it.name)
    .map(it => it.amount > 0 ? `${it.name} (${formatShortRupiah(it.amount)})` : it.name)
    .join(', ');

  return {
    total: calculatedTotal,
    formattedTotal: formatRupiah(calculatedTotal),
    items,
    cleanedDescription: cleanedDescription || raw,
    hasTextItems: true,
    isFormula: true
  };
}

// Export for browser and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatRupiah,
    formatShortRupiah,
    safeEvaluateMath,
    normalizeNumericExpression,
    extractItemAndPrice,
    parseKasbonExpression,
    parseKasbonDetails
  };
} else if (typeof window !== 'undefined') {
  window.KasbonParser = {
    formatRupiah,
    formatShortRupiah,
    safeEvaluateMath,
    normalizeNumericExpression,
    extractItemAndPrice,
    parseKasbonExpression,
    parseKasbonDetails
  };
}
