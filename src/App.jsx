import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Flame,
  Heart,
  BookOpen,
  Compass,
  Trophy,
  Lock,
  Check,
  Star,
  Sparkles,
  ChevronDown,
  ChevronUp,
  X,
  ArrowRight,
  RotateCcw,
  Award,
  Unlock,
  Play,
  CheckCircle2,
  XCircle,
  Lightbulb,
  PartyPopper,
  Target,
} from 'lucide-react';

// ============================================================================
// 1. UTILIDADES MATEMÁTICAS Y DE FORMATO UNICODE
// ============================================================================

const SUPERSCRIPTS = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
  '+': '⁺',
  '/': '⁄',
  '(': '⁽',
  ')': '⁾',
  x: 'ˣ',
  n: 'ⁿ',
};

/** Convierte una cadena o número a superíndices Unicode limpios */
function toSup(val) {
  return String(val)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] || ch)
    .join('');
}

/** Entero aleatorio inclusivo [min, max] */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Entero aleatorio distinto de cero */
function randNonZero(min, max) {
  let n = 0;
  while (n === 0) {
    n = randInt(min, max);
  }
  return n;
}

/** Elige un elemento aleatorio de un arreglo */
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Mezcla un arreglo usando Fisher-Yates */
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Máximo común divisor */
function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/** Formatea una fracción simplificada como cadena limpia */
function formatFrac(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  if (num === 0) return '0';
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

/** Formatea un factor lineal (x + k) o (x - k) */
function formatLinearFactor(k) {
  if (k === 0) return 'x';
  return k > 0 ? `(x + ${k})` : `(x - ${Math.abs(k)})`;
}

/** Formatea un polinomio de segundo grado ax² + bx + c */
function formatQuadratic(a, b, c) {
  const parts = [];
  if (a !== 0) {
    if (a === 1) parts.push('x²');
    else if (a === -1) parts.push('-x²');
    else parts.push(`${a}x²`);
  }
  if (b !== 0) {
    const sign = b > 0 ? (parts.length ? ' + ' : '') : parts.length ? ' - ' : '-';
    const absB = Math.abs(b);
    parts.push(`${sign}${absB === 1 ? '' : absB}x`);
  }
  if (c !== 0 || parts.length === 0) {
    const sign = c > 0 ? (parts.length ? ' + ' : '') : parts.length ? ' - ' : '-';
    parts.push(`${sign}${Math.abs(c)}`);
  }
  return parts.join('');
}

/** Formatea un término axⁿ */
function formatTerm(coef, exp, isFirst = true) {
  if (coef === 0) return '';
  const sign = coef > 0 ? (isFirst ? '' : ' + ') : isFirst ? '-' : ' - ';
  const absC = Math.abs(coef);
  if (exp === 0) return `${sign}${absC}`;
  const coefStr = absC === 1 ? '' : `${absC}`;
  if (exp === 1) return `${sign}${coefStr}x`;
  return `${sign}${coefStr}x${toSup(exp)}`;
}

/** Garantiza exactamente 4 opciones únicas con la correcta incluida y mezcladas */
function buildOptions(correct, distractors, fallbackGenerator) {
  const unique = new Set([String(correct)]);
  for (const d of distractors) {
    if (unique.size >= 4) break;
    if (d !== undefined && d !== null && String(d).trim() !== '') {
      unique.add(String(d));
    }
  }
  let guard = 0;
  while (unique.size < 4 && guard < 30) {
    guard++;
    const fb = fallbackGenerator ? fallbackGenerator(guard) : `${correct} (${guard})`;
    if (fb && String(fb).trim() !== '') {
      unique.add(String(fb));
    }
  }
  return shuffle(Array.from(unique).slice(0, 4));
}

// ============================================================================
// 2. DATOS DE LOS 8 NIVELES, TEORÍA Y FRASES MOTIVADORAS
// ============================================================================

const EMPOWERING_QUOTES = [
  '¡Felicitaciones! Eres muy inteligente',
  'Te ves muy bonita cuando piensas',
  '¡Eres imparable, ninguna derivada te detiene!',
  'Tu mente brillante puede con cualquier límite',
  'Cada ejercicio te hace más fuerte y segura',
  'Las matemáticas también brillan con tu talento',
];

const CAT_MESSAGES = {
  welcome: [
    '¡Hola! Soy Michi. ¿Lista para brillar con las mates hoy?',
    '¡Qué alegría verte! Elige un nivel y vamos paso a paso.',
    '¡Tú puedes con todo! Empecemos tu reto diario.',
  ],
  quizStart: [
    '¡Respira hondo y confía en tu intuición matemática!',
    'Lee con calma, ¡tú sabes cómo resolver esto!',
    '¡Paso a paso se conquista cualquier ejercicio!',
  ],
  correct: [
    '¡Purr-fecto! ¡Eres súper brillante!',
    '¡Exacto! Lo hiciste increíble, sigue así.',
    '¡Bravo! Tu mente es una maravilla.',
    '¡Siii! Cada vez lo dominas mejor.',
  ],
  wrong: [
    '¡No pasa nada! Equivocarse es parte de aprender.',
    '¡Ánimo! Mira los pasos y la próxima será pan comido.',
    '¡Casi! Ya verás qué claro queda con la explicación.',
  ],
  quizPass: [
    '¡Lo lograste! Estoy súper orgulloso de ti.',
    '¡Reto completado! Tu esfuerzo brilla muchísimo.',
  ],
  quizRetry: [
    '¡Buen intento! Un repaso rápido y desbloqueas el nivel.',
    '¡Vas muy bien! Inténtalo de nuevo, estás muy cerca.',
  ],
};

const LEVELS = [
  {
    id: 1,
    shortTitle: 'Exponentes y Raíces',
    title: 'Nivel 1 · Exponentes y Raíces',
    subtitle: 'Leyes de potencias y raíces fraccionarias',
    emoji: '🌱',
    theory: {
      formulas: [
        'xᵃ · xᵇ = xᵃ⁺ᵇ  (misma base, se suman exponentes)',
        'x⁻ⁿ = 1 / xⁿ  (exponente negativo invierte la base)',
        'ⁿ√(xᵐ) = xᵐ⁄ⁿ  (el índice de la raíz va al denominador)',
      ],
      tricks: [
        'Si multiplicas bases iguales y hay un signo negativo, suma respetando los signos: x⁵ · x⁻² = x³.',
        'Recuerda: √x siempre tiene índice 2 oculto, así que √x = x¹⁄².',
      ],
      example: {
        problem: 'Expresa ³√(x²) como potencia fraccionaria y simplifica x⁴ · x⁻⁶.',
        steps: [
          'En ³√(x²), el exponente interno (2) va arriba y el índice (3) abajo → x²⁄³.',
          'En x⁴ · x⁻⁶, sumamos exponentes: 4 + (-6) = -2 → x⁻² = 1/x².',
        ],
        answer: 'x²⁄³  y  1/x²',
      },
    },
  },
  {
    id: 2,
    shortTitle: 'Factorización',
    title: 'Nivel 2 · Factorización',
    subtitle: 'Trinomios x² + bx + c y diferencia de cuadrados',
    emoji: '🌸',
    theory: {
      formulas: [
        'x² + bx + c = (x + p)(x + q), donde p + q = b y p · q = c',
        'x² - a² = (x - a)(x + a)  (Diferencia de cuadrados)',
      ],
      tricks: [
        'Para x² + bx + c, busca primero dos números que multiplicados den c, y luego verifica cuál pareja suma b.',
        'La diferencia de cuadrados SIEMPRE lleva un signo menos en el medio: x² + 9 NO se factoriza así en los reales.',
      ],
      example: {
        problem: 'Factoriza x² - 5x + 6',
        steps: [
          'Buscamos dos números que multiplicados den +6 y sumados den -5.',
          'Esos números son -2 y -3, porque (-2)(-3) = +6 y (-2) + (-3) = -5.',
          'Escribimos los binomios: (x - 2)(x - 3).',
        ],
        answer: '(x - 2)(x - 3)',
      },
    },
  },
  {
    id: 3,
    shortTitle: 'Inecuaciones',
    title: 'Nivel 3 · Inecuaciones e Intervalos',
    subtitle: 'Desigualdades lineales y notación de intervalos',
    emoji: '🎀',
    theory: {
      formulas: [
        'x > a  ⇔  (a, ∞)   |   x ≥ a  ⇔  [a, ∞)',
        'x < a  ⇔  (-∞, a)  |   x ≤ a  ⇔  (-∞, a]',
        'Si multiplicas o divides por un número NEGATIVO, ¡el signo se voltea!',
      ],
      tricks: [
        'Paréntesis ( ) = abierto (no incluye el número: < o >). Corchete [ ] = cerrado (sí lo incluye: ≤ o ≥).',
        'El infinito ∞ y -∞ SIEMPRE llevan paréntesis, nunca corchete.',
      ],
      example: {
        problem: 'Resuelve -2x + 4 ≤ 10 y escríbelo como intervalo.',
        steps: [
          'Restamos 4 en ambos lados: -2x ≤ 6.',
          'Dividimos entre -2 y VOLTEAMOS el signo ≤ a ≥: x ≥ -3.',
          'En notación de intervalo (cerrado en -3): [-3, ∞).',
        ],
        answer: '[-3, ∞)',
      },
    },
  },
  {
    id: 4,
    shortTitle: 'Funciones y Dominio',
    title: 'Nivel 4 · Funciones, Dominio y Rango',
    subtitle: 'Evaluación f(x), raíces y denominadores',
    emoji: '🦋',
    theory: {
      formulas: [
        'Evaluar f(a): reemplaza cada x por el valor a.',
        'Función racional f(x) = P(x)/Q(x): exige Q(x) ≠ 0.',
        'Función con raíz cuadrada f(x) = √g(x): exige g(x) ≥ 0.',
      ],
      tricks: [
        'Si ves una fracción con x abajo, iguala el denominador a 0 para encontrar los valores prohibidos.',
        'Si ves una raíz par √(...), plantea la inecuación "lo de adentro ≥ 0" usando el Nivel 3.',
      ],
      example: {
        problem: 'Halla el dominio de f(x) = √(x - 4)',
        steps: [
          'Lo que está dentro de la raíz no puede ser negativo: x - 4 ≥ 0.',
          'Despejamos x: x ≥ 4.',
          'El dominio es el intervalo [4, ∞).',
        ],
        answer: '[4, ∞)',
      },
    },
  },
  {
    id: 5,
    shortTitle: 'Recta y Pendiente',
    title: 'Nivel 5 · La Recta y Pendiente',
    subtitle: 'Pendiente m entre dos puntos y forma y = mx + b',
    emoji: '📐',
    theory: {
      formulas: [
        'm = (y₂ - y₁) / (x₂ - x₁)  (pendiente entre dos puntos)',
        'y = mx + b  →  m es la pendiente, b es el intercepto con el eje Y',
      ],
      tricks: [
        'Pendiente positiva (m > 0): la recta sube. Pendiente negativa (m < 0): la recta baja.',
        '¡Dato clave! La pendiente m es la base intuitiva de la derivada en cálculo.',
      ],
      example: {
        problem: 'Calcula la pendiente entre P₁(1, 2) y P₂(4, 11).',
        steps: [
          'Aplicamos m = (y₂ - y₁) / (x₂ - x₁).',
          'Sustituimos: m = (11 - 2) / (4 - 1) = 9 / 3.',
          'Simplificamos: m = 3.',
        ],
        answer: 'm = 3',
      },
    },
  },
  {
    id: 6,
    shortTitle: 'Trigonometría',
    title: 'Nivel 6 · Trigonometría Esencial',
    subtitle: 'Grados, radianes, ángulos notables e identidades',
    emoji: '🌙',
    theory: {
      formulas: [
        '180° = π rad  →  30° = π/6, 45° = π/4, 60° = π/3, 90° = π/2',
        'sen²(x) + cos²(x) = 1  (Identidad pitagórica fundamental)',
        'tan(x) = sen(x) / cos(x)',
      ],
      tricks: [
        'Truco de la mano para sen(x) en 0, π/6, π/4, π/3, π/2: √0/2, √1/2, √2/2, √3/2, √4/2.',
        'Para cos(x) es el mismo orden pero al revés: 1, √3/2, √2/2, 1/2, 0.',
      ],
      example: {
        problem: 'Convierte 60° a radianes y halla sen(π/6).',
        steps: [
          'Multiplicamos 60° por (π / 180°): 60π / 180 = π/3.',
          'El ángulo π/6 equivale a 30°, y sen(30°) = 1/2.',
        ],
        answer: 'π/3  y  1/2',
      },
    },
  },
  {
    id: 7,
    shortTitle: 'Límites Algebraicos',
    title: 'Nivel 7 · Límites Algebraicos',
    subtitle: 'Sustitución directa e indeterminaciones 0/0',
    emoji: '✨',
    theory: {
      formulas: [
        'Primero intenta sustitución directa: evalúa x = a.',
        'Si obtienes 0/0 (indeterminación), factoriza (Nivel 2), simplifica el factor (x - a) y vuelve a evaluar.',
      ],
      tricks: [
        'En límites 0/0 con x → a, el "culpable" que se debe cancelar casi siempre es el factor (x - a).',
        'Usa diferencia de cuadrados o trinomios para romper el 0/0 en segundos.',
      ],
      example: {
        problem: 'Calcula lim (x → 3) (x² - 9) / (x - 3)',
        steps: [
          'Al sustituir x = 3 obtenemos (9 - 9)/(3 - 3) = 0/0 (indeterminado).',
          'Factorizamos el numerador: (x - 3)(x + 3) / (x - 3).',
          'Cancelamos (x - 3) y queda lim (x → 3) (x + 3) = 3 + 3 = 6.',
        ],
        answer: '6',
      },
    },
  },
  {
    id: 8,
    shortTitle: 'Derivadas Básicas',
    title: 'Nivel 8 · Derivadas Básicas',
    subtitle: 'Regla de la potencia, constantes y sumas',
    emoji: '👑',
    theory: {
      formulas: [
        'Si f(x) = c (constante), entonces f\'(x) = 0',
        'Si f(x) = axⁿ, entonces f\'(x) = (a·n)xⁿ⁻¹  (Regla de la potencia)',
        'La derivada de una suma es la suma de las derivadas.',
      ],
      tricks: [
        '¡Baja el exponente a multiplicar y réstale 1 al exponente que queda arriba!',
        'La derivada de kx siempre es k (porque x¹ baja a 1 y queda x⁰ = 1).',
      ],
      example: {
        problem: 'Deriva f(x) = 3x⁴ + 5x - 7',
        steps: [
          'Derivada de 3x⁴: bajamos el 4 → (3·4)x⁴⁻¹ = 12x³.',
          'Derivada de 5x: queda solo la constante → 5.',
          'Derivada de -7 (constante): es 0.',
        ],
        answer: 'f\'(x) = 12x³ + 5',
      },
    },
  },
];

// ============================================================================
// 3. GENERADORES AUTOMÁTICOS DE EJERCICIOS INFINITOS (8 NIVELES)
// ============================================================================

/** Nivel 1: Exponentes y Raíces */
function generateLevel1() {
  const variant = randInt(1, 3);

  if (variant === 1) {
    // Multiplicación de bases iguales: x^a · x^b
    const a = randNonZero(-5, 7);
    let b = randNonZero(-5, 7);
    while (a + b === 0) b = randNonZero(-5, 7);
    const sum = a + b;
    const correct = sum === 1 ? 'x' : `x${toSup(sum)}`;
    const prod = a * b;
    const diff = a - b;

    const options = buildOptions(
      correct,
      [
        prod === 1 ? 'x' : `x${toSup(prod)}`,
        diff === 0 ? '1' : diff === 1 ? 'x' : `x${toSup(diff)}`,
        `x${toSup(sum + 1)}`,
        `x${toSup(sum - 1)}`,
      ],
      (k) => `x${toSup(sum + k + 2)}`
    );

    return {
      question: 'Simplifica la siguiente multiplicación de potencias:',
      expression: `x${toSup(a)} · x${toSup(b)}`,
      correct,
      options,
      explanation: [
        'Al multiplicar potencias con la misma base (x), se suman los exponentes: xᵃ · xᵇ = xᵃ⁺ᵇ.',
        `Sumamos los exponentes: (${a}) + (${b}) = ${sum}.`,
        `Por lo tanto, el resultado es ${correct}.`,
      ],
    };
  }

  if (variant === 2) {
    // Exponente negativo a fracción positiva
    const n = randInt(2, 6);
    const coef = pick([1, 1, 2, 3, 4]);
    const expr = coef === 1 ? `x${toSup(-n)}` : `${coef}x${toSup(-n)}`;
    const correct = coef === 1 ? `1 / x${toSup(n)}` : `${coef} / x${toSup(n)}`;

    const options = buildOptions(
      correct,
      [
        coef === 1 ? `-x${toSup(n)}` : `-${coef}x${toSup(n)}`,
        coef === 1 ? `1 / x${toSup(-n)}` : `1 / (${coef}x${toSup(n)})`,
        coef === 1 ? `x / ${n}` : `${coef}x / ${n}`,
        `-${coef} / x${toSup(n)}`,
      ],
      (k) => `${coef} / x${toSup(n + k)}`
    );

    return {
      question: 'Reescribe usando únicamente exponentes positivos:',
      expression: expr,
      correct,
      options,
      explanation: [
        'La ley del exponente negativo indica que x⁻ⁿ = 1 / xⁿ.',
        coef === 1
          ? `Invertimos x${toSup(-n)} para cambiar el signo del exponente.`
          : `El coeficiente ${coef} se mantiene en el numerador y solo x${toSup(-n)} baja al denominador.`,
        `Resultado final: ${correct}.`,
      ],
    };
  }

  // Variant 3: Conversión de raíz a potencia fraccionaria
  const root = randInt(2, 5);
  let exp = randInt(1, 5);
  while (exp % root === 0) exp = randInt(1, 5);
  const g = gcd(exp, root);
  const num = exp / g;
  const den = root / g;
  const rootPrefix = root === 2 ? '' : toSup(root);
  const inside = exp === 1 ? 'x' : `x${toSup(exp)}`;
  const expr = `${rootPrefix}√(${inside})`;
  const correct = `x${toSup(`${num}/${den}`)}`;

  const options = buildOptions(
    correct,
    [
      `x${toSup(`${den}/${num}`)}`,
      `x${toSup(exp * root)}`,
      `x${toSup(`${num}/${den + 1}`)}`,
      `x${toSup(`-${num}/${den}`)}`,
    ],
    (k) => `x${toSup(`${num + k}/${den}`)}`
  );

  return {
    question: 'Convierte la raíz a una potencia con exponente fraccionario:',
    expression: expr,
    correct,
    options,
    explanation: [
      'Usamos la regla ⁿ√(xᵐ) = xᵐ⁄ⁿ: el exponente de x va en el numerador y el índice de la raíz en el denominador.',
      `Aquí el exponente interno es ${exp} y el índice de la raíz es ${root}.`,
      g > 1
        ? `Simplificamos la fracción ${exp}/${root} = ${num}/${den}, obteniendo ${correct}.`
        : `Formamos la fracción ${num}/${den}, obteniendo ${correct}.`,
    ],
  };
}

/** Nivel 2: Factorización */
function generateLevel2() {
  const variant = randInt(1, 2);

  if (variant === 1) {
    // Trinomio x² + bx + c
    const p = randNonZero(-6, 6);
    let q = randNonZero(-6, 6);
    while (p === -q) q = randNonZero(-6, 6); // Evitar diferencia de cuadrados aquí
    const b = p + q;
    const c = p * q;
    const expr = formatQuadratic(1, b, c);

    // Ordenar factores para evitar ambigüedad visual
    const [f1, f2] = p <= q ? [p, q] : [q, p];
    const correct = `${formatLinearFactor(f1)}${formatLinearFactor(f2)}`;

    const options = buildOptions(
      correct,
      [
        `${formatLinearFactor(-f1)}${formatLinearFactor(-f2)}`,
        `${formatLinearFactor(f1)}${formatLinearFactor(-f2)}`,
        `${formatLinearFactor(-f1)}${formatLinearFactor(f2)}`,
        `${formatLinearFactor(b)}${formatLinearFactor(1)}`,
      ],
      (k) => `${formatLinearFactor(f1 + k)}${formatLinearFactor(f2)}`
    );

    return {
      question: 'Factoriza el siguiente trinomio:',
      expression: expr,
      correct,
      options,
      explanation: [
        `Buscamos dos números p y q tales que p + q = ${b} y p · q = ${c}.`,
        `Comprobamos con ${f1} y ${f2}: (${f1}) + (${f2}) = ${b} y (${f1}) · (${f2}) = ${c}.`,
        `Por lo tanto, ${expr} = ${correct}.`,
      ],
    };
  }

  // Variant 2: Diferencia de cuadrados x² - a²
  const a = randInt(2, 11);
  const aSq = a * a;
  const expr = `x² - ${aSq}`;
  const correct = `(x - ${a})(x + ${a})`;

  const options = buildOptions(
    correct,
    [
      `(x - ${a})²`,
      `(x + ${a})²`,
      `(x - ${aSq})(x + 1)`,
      `(x - ${a + 1})(x + ${a - 1})`,
    ],
    (k) => `(x - ${a + k})(x + ${a + k})`
  );

  return {
    question: 'Factoriza la siguiente diferencia de cuadrados:',
    expression: expr,
    correct,
    options,
    explanation: [
      'Identificamos la forma a² - b² = (a - b)(a + b).',
      `La raíz cuadrada de x² es x, y la raíz cuadrada de ${aSq} es ${a}.`,
      `Aplicando la fórmula obtenemos: ${correct}.`,
    ],
  };
}

/** Nivel 3: Inecuaciones e Intervalos */
function generateLevel3() {
  // Asegurar que haya casos con coeficiente negativo (50% probabilidad)
  const isNegative = Math.random() < 0.55;
  const aAbs = randInt(2, 6);
  const a = isNegative ? -aAbs : aAbs;
  const root = randInt(-6, 6);
  const b = randNonZero(-10, 10);
  const c = a * root + b; // Garantiza solución entera exacta x <op> root

  const ops = ['>', '<', '≥', '≤'];
  const op = pick(ops);
  const flippedMap = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
  const finalOp = isNegative ? flippedMap[op] : op;

  const toInterval = (sym, val) => {
    if (sym === '>') return `(${val}, ∞)`;
    if (sym === '≥') return `[${val}, ∞)`;
    if (sym === '<') return `(-∞, ${val})`;
    return `(-∞, ${val}]`;
  };

  const correct = toInterval(finalOp, root);
  const wrongNoFlip = toInterval(op, root);
  const wrongBracket = toInterval(
    finalOp === '>' ? '≥' : finalOp === '≥' ? '>' : finalOp === '<' ? '≤' : '<',
    root
  );
  const wrongSignRoot = toInterval(finalOp, -root === root ? root + 2 : -root);

  const bStr = b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
  const expr = `${a}x ${bStr} ${op} ${c}`;

  const options = buildOptions(
    correct,
    [wrongNoFlip, wrongBracket, wrongSignRoot, toInterval(flippedMap[finalOp], -root)],
    (k) => toInterval(finalOp, root + k)
  );

  const rhsAfterB = c - b;
  const steps = [
    `Pasamos ${b > 0 ? `+${b}` : b} al otro lado: ${a}x ${op} ${c} ${b > 0 ? `- ${b}` : `+ ${Math.abs(b)}`} → ${a}x ${op} ${rhsAfterB}.`,
  ];
  if (isNegative) {
    steps.push(
      `Dividimos entre ${a}. ¡Ojo! Al dividir por un número negativo, el signo ${op} se voltea a ${finalOp}: x ${finalOp} ${root}.`
    );
  } else {
    steps.push(`Dividimos entre ${a} (positivo, el signo se mantiene): x ${finalOp} ${root}.`);
  }
  steps.push(`En notación de intervalo, x ${finalOp} ${root} se escribe como ${correct}.`);

  return {
    question: 'Resuelve la inecuación y elige el intervalo solución:',
    expression: expr,
    correct,
    options,
    explanation: steps,
  };
}

/** Nivel 4: Funciones, Dominio y Rango */
function generateLevel4() {
  const variant = randInt(1, 3);

  if (variant === 1) {
    // Evaluación de función f(x) = ax² + bx + c
    const a = randInt(1, 3);
    const b = randNonZero(-5, 5);
    const c = randNonZero(-6, 6);
    const x0 = randNonZero(-3, 4);
    const val = a * x0 * x0 + b * x0 + c;
    const correct = `${val}`;
    const expr = `f(x) = ${formatQuadratic(a, b, c)}`;

    const wrongSign = a * x0 * x0 - b * x0 + c;
    const wrongSq = a * (-x0 * x0) + b * x0 + c;
    const options = buildOptions(
      correct,
      [`${wrongSign}`, `${wrongSq}`, `${val + 2}`, `${val - 3}`],
      (k) => `${val + k * 3}`
    );

    return {
      question: `Evalúa la función en x = ${x0}, es decir, calcula f(${x0}):`,
      expression: expr,
      correct,
      options,
      explanation: [
        `Sustituimos x = ${x0} en ${expr}.`,
        `f(${x0}) = ${a}(${x0})² ${b >= 0 ? '+' : '-'} ${Math.abs(b)}(${x0}) ${c >= 0 ? '+' : '-'} ${Math.abs(c)}.`,
        `Calculamos: ${a * x0 * x0} ${b * x0 >= 0 ? '+' : '-'} ${Math.abs(b * x0)} ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = ${val}.`,
      ],
    };
  }

  if (variant === 2) {
    // Dominio de función racional con diferencia de cuadrados (Nivel 2)
    const a = randInt(2, 6);
    const aSq = a * a;
    const numC = randInt(1, 5);
    const expr = `f(x) = (x + ${numC}) / (x² - ${aSq})`;
    const correct = `ℝ - {-${a}, ${a}}`;

    const options = buildOptions(
      correct,
      [
        `ℝ - {${a}}`,
        `ℝ - {${aSq}}`,
        `[-${a}, ${a}]`,
        `ℝ - {-${numC}}`,
      ],
      (k) => `ℝ - {${a + k}}`
    );

    return {
      question: '¿Cuál es el dominio de la siguiente función racional?',
      expression: expr,
      correct,
      options,
      explanation: [
        'El denominador nunca puede ser cero: x² - ' + aSq + ' ≠ 0.',
        `Factorizamos usando diferencia de cuadrados: (x - ${a})(x + ${a}) ≠ 0.`,
        `Los valores prohibidos son x = ${a} y x = -${a}. Así, Dom(f) = ${correct}.`,
      ],
    };
  }

  // Variant 3: Dominio de raíz cuadrada (Nivel 3)
  const isNeg = Math.random() < 0.45;
  const a = isNeg ? -randInt(1, 3) : randInt(1, 3);
  const root = randInt(-5, 5);
  const b = -a * root; // ax + b >= 0 => ax >= -b
  const bStr = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
  const aStr = a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`;
  const expr = `f(x) = √(${aStr}${bStr})`;
  const correct = isNeg ? `(-∞, ${root}]` : `[${root}, ∞)`;

  const options = buildOptions(
    correct,
    [
      isNeg ? `[${root}, ∞)` : `(-∞, ${root}]`,
      isNeg ? `(-∞, ${root})` : `(${root}, ∞)`,
      isNeg ? `(-∞, ${-root}]` : `[${-root}, ∞)`,
      'ℝ',
    ],
    (k) => `[${root + k}, ∞)`
  );

  return {
    question: 'Determina el dominio de esta función con raíz cuadrada:',
    expression: expr,
    correct,
    options,
    explanation: [
      `Lo que está dentro de una raíz cuadrada debe ser ≥ 0: ${aStr}${bStr} ≥ 0.`,
      isNeg
        ? `Despejamos y al dividir por ${a} (negativo) volteamos el signo: x ≤ ${root}.`
        : `Despejamos x manteniendo el signo: x ≥ ${root}.`,
      `En forma de intervalo cerrado, el dominio es ${correct}.`,
    ],
  };
}

/** Nivel 5: La Recta y Pendiente */
function generateLevel5() {
  const variant = randInt(1, 2);

  if (variant === 1) {
    // Pendiente entre dos puntos con resultado limpio
    const x1 = randInt(-4, 4);
    const dx = randNonZero(-4, 4);
    const x2 = x1 + dx;
    const m = randNonZero(-5, 5);
    const y1 = randInt(-5, 5);
    const y2 = y1 + m * dx;

    const correct = `${m}`;
    const expr = `P₁(${x1}, ${y1})  y  P₂(${x2}, ${y2})`;
    const invM = formatFrac(dx, y2 - y1);

    const options = buildOptions(
      correct,
      [`${-m}`, invM, `${m + 1}`, `${m - 2}`],
      (k) => `${m + k + 2}`
    );

    return {
      question: 'Calcula la pendiente m de la recta que pasa por los puntos:',
      expression: expr,
      correct,
      options,
      explanation: [
        'Usamos la fórmula de la pendiente: m = (y₂ - y₁) / (x₂ - x₁).',
        `Sustituimos: m = (${y2} - (${y1})) / (${x2} - (${x1})) = ${y2 - y1} / ${dx}.`,
        `Dividimos y obtenemos m = ${m}.`,
      ],
    };
  }

  // Variant 2: Identificar pendiente m e intercepto b en y = mx + b (a veces reordenada)
  const m = randNonZero(-7, 7);
  const b = randNonZero(-8, 8);
  const flippedOrder = Math.random() < 0.45;
  const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
  const expr = flippedOrder
    ? `y = ${b} ${m > 0 ? '+' : '-'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}x`
    : `y = ${mStr} ${b > 0 ? '+' : '-'} ${Math.abs(b)}`;

  const correct = `m = ${m}, b = ${b}`;
  const options = buildOptions(
    correct,
    [
      `m = ${b}, b = ${m}`,
      `m = ${-m}, b = ${b}`,
      `m = ${m}, b = ${-b}`,
      `m = ${-m}, b = ${-b}`,
    ],
    (k) => `m = ${m + k}, b = ${b}`
  );

  return {
    question: 'Identifica la pendiente (m) y el intercepto con el eje Y (b):',
    expression: expr,
    correct,
    options,
    explanation: [
      'En la ecuación y = mx + b, la pendiente m es SIEMPRE el coeficiente que acompaña a x.',
      'El intercepto b es el término independiente (el número solo).',
      `Observando ${expr}, tenemos m = ${m} y b = ${b}.`,
    ],
  };
}

/** Nivel 6: Trigonometría Esencial */
function generateLevel6() {
  const variant = randInt(1, 3);

  const angleTable = [
    { deg: '0°', rad: '0', sen: '0', cos: '1', tan: '0' },
    { deg: '30°', rad: 'π/6', sen: '1/2', cos: '√3/2', tan: '√3/3' },
    { deg: '45°', rad: 'π/4', sen: '√2/2', cos: '√2/2', tan: '1' },
    { deg: '60°', rad: 'π/3', sen: '√3/2', cos: '1/2', tan: '√3' },
    { deg: '90°', rad: 'π/2', sen: '1', cos: '0', tan: null },
  ];

  const convTable = [
    { deg: '30°', rad: 'π/6' },
    { deg: '45°', rad: 'π/4' },
    { deg: '60°', rad: 'π/3' },
    { deg: '90°', rad: 'π/2' },
    { deg: '120°', rad: '2π/3' },
    { deg: '135°', rad: '3π/4' },
    { deg: '150°', rad: '5π/6' },
    { deg: '180°', rad: 'π' },
    { deg: '270°', rad: '3π/2' },
    { deg: '360°', rad: '2π' },
  ];

  if (variant === 1) {
    // Conversión grados <-> radianes
    const item = pick(convTable);
    const degToRad = Math.random() < 0.5;

    if (degToRad) {
      const correct = item.rad;
      const others = shuffle(convTable.filter((c) => c.rad !== correct)).map((c) => c.rad);
      const options = buildOptions(correct, others.slice(0, 3));
      return {
        question: 'Convierte el siguiente ángulo de grados a radianes:',
        expression: item.deg,
        correct,
        options,
        explanation: [
          'Para pasar de grados a radianes multiplicamos por π / 180°.',
          `${item.deg} · (π / 180°) = ${item.rad} rad.`,
          `Respuesta correcta: ${correct}.`,
        ],
      };
    } else {
      const correct = item.deg;
      const others = shuffle(convTable.filter((c) => c.deg !== correct)).map((c) => c.deg);
      const options = buildOptions(correct, others.slice(0, 3));
      return {
        question: 'Convierte el siguiente ángulo de radianes a grados:',
        expression: `${item.rad} rad`,
        correct,
        options,
        explanation: [
          'Para pasar de radianes a grados reemplazamos π por 180°.',
          `Al sustituir π = 180° en ${item.rad}, obtenemos ${item.deg}.`,
        ],
      };
    }
  }

  if (variant === 2) {
    // Valores exactos de sen, cos, tan en ángulos notables
    const fn = pick(['sen', 'cos', 'tan']);
    const validAngles = angleTable.filter((a) => a[fn] !== null);
    const chosen = pick(validAngles);
    const useRad = Math.random() < 0.65;
    const angleLabel = useRad ? chosen.rad : chosen.deg;
    const correct = chosen[fn];

    const pool = ['0', '1', '1/2', '√2/2', '√3/2', '√3', '√3/3'];
    const distractors = [];
    // Distractor realista: confundir sen con cos
    if (fn === 'sen' && chosen.cos !== correct) distractors.push(chosen.cos);
    if (fn === 'cos' && chosen.sen !== correct) distractors.push(chosen.sen);
    for (const p of shuffle(pool)) {
      if (p !== correct && !distractors.includes(p)) distractors.push(p);
    }

    const options = buildOptions(correct, distractors);
    return {
      question: '¿Cuál es el valor exacto de la siguiente expresión trigonométrica?',
      expression: `${fn}(${angleLabel})`,
      correct,
      options,
      explanation: [
        useRad
          ? `Recordamos que ${chosen.rad} rad equivale a ${chosen.deg}.`
          : `Ubicamos el ángulo notable ${chosen.deg} (${chosen.rad} rad).`,
        `En la tabla de ángulos notables, ${fn}(${angleLabel}) = ${correct}.`,
      ],
    };
  }

  // Variant 3: Identidad pitagórica sen²(x) + cos²(x) = 1
  const subType = randInt(1, 2);
  if (subType === 1) {
    const k = randInt(2, 9);
    const correct = `${k}`;
    const expr = `${k}·sen²(x) + ${k}·cos²(x)`;
    const options = buildOptions(correct, ['1', `${k * 2}`, '0', `${k}·tan²(x)`]);
    return {
      question: 'Simplifica usando la identidad trigonométrica fundamental:',
      expression: expr,
      correct,
      options,
      explanation: [
        `Sacamos factor común ${k}: ${k}·[sen²(x) + cos²(x)].`,
        'Por la identidad pitagórica, sen²(x) + cos²(x) = 1.',
        `Entonces nos queda ${k} · 1 = ${k}.`,
      ],
    };
  } else {
    const den = pick([4, 5, 9, 16, 25]);
    const num = randInt(1, den - 1);
    const rem = den - num;
    const correct = formatFrac(rem, den);
    const givenStr = formatFrac(num, den);
    const options = buildOptions(
      correct,
      [
        givenStr,
        formatFrac(rem + 1, den),
        formatFrac(den + num, den),
        `-${correct}`,
      ],
      (k) => formatFrac(rem + k, den)
    );
    return {
      question: `Si sen²(x) = ${givenStr}, ¿cuál es el valor de cos²(x)?`,
      expression: `sen²(x) + cos²(x) = 1`,
      correct,
      options,
      explanation: [
        'Despejamos cos²(x) de la identidad fundamental: cos²(x) = 1 - sen²(x).',
        `Sustituimos: cos²(x) = 1 - ${givenStr} = ${den}/${den} - ${num}/${den} = ${rem}/${den}.`,
        `Simplificando obtenemos ${correct}.`,
      ],
    };
  }
}

/** Nivel 7: Límites Algebraicos */
function generateLevel7() {
  const variant = randInt(1, 3);

  if (variant === 1) {
    // Sustitución directa
    const a = randInt(-3, 4);
    const p = randInt(1, 3);
    const q = randNonZero(-4, 4);
    const r = randNonZero(-5, 5);
    const ans = p * a * a + q * a + r;
    const poly = formatQuadratic(p, q, r);
    const correct = `${ans}`;

    const options = buildOptions(
      correct,
      [`${ans + 2}`, `${ans - 2}`, `${p * a + q * a + r}`, `${-ans}`],
      (k) => `${ans + k * 3}`
    );

    return {
      question: 'Calcula el siguiente límite por sustitución directa:',
      expression: `lim (x → ${a}) [ ${poly} ]`,
      correct,
      options,
      explanation: [
        `Como es un polinomio continuo, sustituimos directamente x = ${a}.`,
        `Evaluamos: ${p}(${a})² ${q >= 0 ? '+' : '-'} ${Math.abs(q)}(${a}) ${r >= 0 ? '+' : '-'} ${Math.abs(r)}.`,
        `El resultado del límite es ${ans}.`,
      ],
    };
  }

  if (variant === 2) {
    // Indeterminado 0/0 por diferencia de cuadrados: (x² - a²)/(x - a)
    const a = randInt(2, 8);
    const aSq = a * a;
    const ans = 2 * a;
    const correct = `${ans}`;

    const options = buildOptions(
      correct,
      ['0', `${a}`, 'No existe', `${aSq}`],
      (k) => `${ans + k}`
    );

    return {
      question: 'Resuelve el siguiente límite indeterminado (0/0):',
      expression: `lim (x → ${a}) (x² - ${aSq}) / (x - ${a})`,
      correct,
      options,
      explanation: [
        `Al sustituir x = ${a}, obtenemos (${aSq} - ${aSq}) / (${a} - ${a}) = 0/0 (indeterminación).`,
        `Factorizamos el numerador (Nivel 2): (x - ${a})(x + ${a}) / (x - ${a}).`,
        `Cancelamos el factor (x - ${a}) y evaluamos x + ${a} en x = ${a}: ${a} + ${a} = ${ans}.`,
      ],
    };
  }

  // Variant 3: Indeterminado 0/0 por trinomio: (x² + bx + c)/(x - a)
  const a = randNonZero(-4, 5);
  let k = randNonZero(-5, 5);
  while (k === a) k = randNonZero(-5, 5);
  // Factores: (x - a)(x + k) = x² + (k - a)x - a*k
  const b = k - a;
  const c = -a * k;
  const ans = a + k;
  const correct = `${ans}`;

  const numPoly = formatQuadratic(1, b, c);
  const denFactor = formatLinearFactor(-a);

  const options = buildOptions(
    correct,
    ['0', `${a - k}`, `${-ans}`, `${k}`],
    (step) => `${ans + step + 1}`
  );

  return {
    question: 'Factoriza y calcula el valor del límite:',
    expression: `lim (x → ${a}) (${numPoly}) / ${denFactor}`,
    correct,
    options,
    explanation: [
      `Al evaluar x = ${a} aparece la indeterminación 0/0.`,
      `Factorizamos el numerador: ${numPoly} = ${denFactor}${formatLinearFactor(k)}.`,
      `Cancelamos ${denFactor} y evaluamos ${formatLinearFactor(k)} en x = ${a}: ${a} ${k >= 0 ? '+' : '-'} ${Math.abs(k)} = ${ans}.`,
    ],
  };
}

/** Nivel 8: Derivadas Básicas */
function generateLevel8() {
  const variant = randInt(1, 3);

  if (variant === 1) {
    // Regla de la potencia simple f(x) = a·x^n
    const a = randInt(2, 7);
    const n = randInt(2, 6);
    const newCoef = a * n;
    const newExp = n - 1;
    const correct = formatTerm(newCoef, newExp, true);

    const options = buildOptions(
      correct,
      [
        formatTerm(newCoef, n, true),
        formatTerm(a, newExp, true),
        formatTerm(a + n, newExp, true),
        formatTerm(newCoef, n + 1, true),
      ],
      (k) => formatTerm(newCoef + k, newExp, true)
    );

    return {
      question: 'Calcula la derivada f\'(x) usando la regla de la potencia:',
      expression: `f(x) = ${a}x${toSup(n)}`,
      correct,
      options,
      explanation: [
        'Aplicamos la regla de la potencia: d/dx [a·xⁿ] = (a · n)xⁿ⁻¹.',
        `Bajamos el exponente ${n} a multiplicar a ${a}: ${a} · ${n} = ${newCoef}.`,
        `Restamos 1 al exponente: ${n} - 1 = ${newExp}. Así, f'(x) = ${correct}.`,
      ],
    };
  }

  if (variant === 2) {
    // Derivada de una constante
    const c = randNonZero(-25, 25);
    const correct = '0';
    const options = buildOptions(correct, [`${c}`, '1', `${c}x`, `-${c}`]);

    return {
      question: '¿Cuál es la derivada f\'(x) de la siguiente función constante?',
      expression: `f(x) = ${c}`,
      correct,
      options,
      explanation: [
        `La función f(x) = ${c} es una constante (una línea horizontal sin inclinación).`,
        'La tasa de cambio de cualquier constante es siempre 0.',
        'Por lo tanto, f\'(x) = 0.',
      ],
    };
  }

  // Variant 3: Derivada de un polinomio (suma de términos)
  const a = randInt(1, 5);
  const n = randInt(2, 4);
  const b = randNonZero(-7, 7);
  const c = randNonZero(-9, 9);

  const fExpr = `${formatTerm(a, n, true)}${formatTerm(b, 1, false)}${formatTerm(c, 0, false)}`;
  const d1 = formatTerm(a * n, n - 1, true);
  const d2 = formatTerm(b, 0, false);
  const correct = `${d1}${d2}`;

  const wrongKeepC = `${d1}${d2}${formatTerm(c, 0, false)}`;
  const wrongNoDrop = `${formatTerm(a, n - 1, true)}${d2}`;
  const wrongKeepX = `${d1}${formatTerm(b, 1, false)}`;

  const options = buildOptions(
    correct,
    [wrongKeepC, wrongNoDrop, wrongKeepX, `${formatTerm(a * n, n, true)}${d2}`],
    (k) => `${formatTerm(a * n + k, n - 1, true)}${d2}`
  );

  return {
    question: 'Halla la derivada f\'(x) de la siguiente función:',
    expression: `f(x) = ${fExpr}`,
    correct,
    options,
    explanation: [
      `Derivamos término por término:`,
      `• Derivada de ${formatTerm(a, n, true)} → (${a}·${n})x${toSup(n - 1)} = ${d1}.`,
      `• Derivada de ${formatTerm(b, 1, true)} → ${b}.  • Derivada de ${c} (constante) → 0.`,
      `Juntamos todo: f'(x) = ${correct}.`,
    ],
  };
}

/** Genera un set de 5 ejercicios para el nivel seleccionado */
function generateChallengeForLevel(levelId) {
  const generators = {
    1: generateLevel1,
    2: generateLevel2,
    3: generateLevel3,
    4: generateLevel4,
    5: generateLevel5,
    6: generateLevel6,
    7: generateLevel7,
    8: generateLevel8,
  };
  const gen = generators[levelId] || generateLevel1;
  const questions = [];
  const seenExpressions = new Set();

  for (let i = 0; i < 5; i++) {
    let q = gen();
    let tries = 0;
    while (seenExpressions.has(q.expression) && tries < 8) {
      q = gen();
      tries++;
    }
    seenExpressions.add(q.expression);
    questions.push({ ...q, id: `${levelId}-${i}-${Date.now()}` });
  }
  return questions;
}

// ============================================================================
// 4. COMPONENTES VISUALES: MASCOTA GATITO SVG & CONFETI
// ============================================================================

function KittyMascot({ mood = 'happy', size = 92, className = '' }) {
  // mood: 'happy' | 'thinking' | 'celebrate' | 'comfort'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none shrink-0 ${
        mood === 'celebrate' ? 'animate-kitty-jump' : 'animate-kitty-float'
      } ${className}`}
      aria-label="Mascota gatito Michi con moño rosado"
    >
      {/* Sombra suave inferior */}
      <ellipse cx="60" cy="111" rx="32" ry="6" fill="#FFB6C1" opacity="0.45" />

      {/* Oreja izquierda */}
      <path
        d="M28 50 L20 20 C19 16 24 14 28 17 L50 34 Z"
        fill="#FFFFFF"
        stroke="#F472B6"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M29 44 L25 25 L43 37 Z" fill="#FFD1DC" />

      {/* Oreja derecha */}
      <path
        d="M92 50 L100 20 C101 16 96 14 92 17 L70 34 Z"
        fill="#FFFFFF"
        stroke="#F472B6"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M91 44 L95 25 L77 37 Z" fill="#FFD1DC" />

      {/* Cuerpo tierno */}
      <path
        d="M36 92 C36 82 46 78 60 78 C74 78 84 82 84 92 L86 105 C86 109 80 111 60 111 C40 111 34 109 34 105 Z"
        fill="#FFFFFF"
        stroke="#F472B6"
        strokeWidth="3"
      />
      {/* Patitas */}
      <ellipse cx="47" cy="104" rx="7" ry="5" fill="#FFF0F5" stroke="#F472B6" strokeWidth="2.5" />
      <ellipse cx="73" cy="104" rx="7" ry="5" fill="#FFF0F5" stroke="#F472B6" strokeWidth="2.5" />

      {/* Cabeza redondita */}
      <ellipse cx="60" cy="64" rx="38" ry="32" fill="#FFFFFF" stroke="#F472B6" strokeWidth="3" />

      {/* Moño rosado en la cabeza (sobre oreja derecha / centro-arriba) */}
      <g transform="translate(62, 22) rotate(12)">
        <path
          d="M0 8 C-10 -2 -18 2 -16 11 C-14 19 -5 16 0 11 Z"
          fill="#FF69B4"
          stroke="#DB2777"
          strokeWidth="2"
        />
        <path
          d="M6 8 C16 -2 24 2 22 11 C20 19 11 16 6 11 Z"
          fill="#FF69B4"
          stroke="#DB2777"
          strokeWidth="2"
        />
        <circle cx="3" cy="9.5" r="5" fill="#F43F5E" stroke="#DB2777" strokeWidth="2" />
        <circle cx="1.5" cy="8" r="1.5" fill="#FFE4E1" />
      </g>

      {/* Mejillas rosadas */}
      <ellipse cx="36" cy="70" rx="6.5" ry="4" fill="#FFB6C1" opacity="0.75" />
      <ellipse cx="84" cy="70" rx="6.5" ry="4" fill="#FFB6C1" opacity="0.75" />

      {/* Ojos según estado de ánimo */}
      {mood === 'celebrate' ? (
        <>
          <path d="M40 62 Q45 55 50 62" stroke="#374151" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M70 62 Q75 55 80 62" stroke="#374151" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Destellos */}
          <path d="M16 40 L18 35 L20 40 L25 42 L20 44 L18 49 L16 44 L11 42 Z" fill="#F43F5E" />
          <path d="M101 48 L102.5 44 L104 48 L108 49.5 L104 51 L102.5 55 L101 51 L97 49.5 Z" fill="#FF69B4" />
        </>
      ) : mood === 'comfort' ? (
        <>
          <circle cx="45" cy="61" r="4.5" fill="#374151" />
          <circle cx="43.5" cy="59.5" r="1.6" fill="#FFFFFF" />
          <circle cx="75" cy="61" r="4.5" fill="#374151" />
          <circle cx="73.5" cy="59.5" r="1.6" fill="#FFFFFF" />
          {/* Cejitas tiernas de empatía */}
          <path d="M39 53 Q45 51 49 54" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
          <path d="M81 53 Q75 51 71 54" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : mood === 'thinking' ? (
        <>
          <circle cx="45" cy="60" r="4.8" fill="#374151" />
          <circle cx="46.5" cy="58.5" r="1.7" fill="#FFFFFF" />
          <circle cx="75" cy="60" r="4.8" fill="#374151" />
          <circle cx="76.5" cy="58.5" r="1.7" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="45" cy="61" r="5" fill="#374151" />
          <circle cx="43.5" cy="59" r="1.8" fill="#FFFFFF" />
          <circle cx="47" cy="63" r="0.9" fill="#FFFFFF" />
          <circle cx="75" cy="61" r="5" fill="#374151" />
          <circle cx="73.5" cy="59" r="1.8" fill="#FFFFFF" />
          <circle cx="77" cy="63" r="0.9" fill="#FFFFFF" />
        </>
      )}

      {/* Naricita rosada */}
      <polygon points="57,67 63,67 60,70.5" fill="#F43F5E" />

      {/* Boquita */}
      {mood === 'celebrate' ? (
        <path d="M53 72 Q60 80 67 72 Z" fill="#FB7185" stroke="#374151" strokeWidth="2" strokeLinejoin="round" />
      ) : mood === 'comfort' ? (
        <path d="M55 75 Q60 72 65 75" stroke="#374151" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      ) : (
        <path
          d="M53 72 Q56.5 76 60 72 Q63.5 76 67 72"
          stroke="#374151"
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Bigotes */}
      <g stroke="#F472B6" strokeWidth="2" strokeLinecap="round">
        <line x1="18" y1="64" x2="31" y2="66" />
        <line x1="17" y1="71" x2="31" y2="71" />
        <line x1="102" y1="64" x2="89" y2="66" />
        <line x1="103" y1="71" x2="89" y2="71" />
      </g>
    </svg>
  );
}

/** Animación de confeti para el modal de racha de 7 días */
function ConfettiOverlay() {
  const pieces = useMemo(() => {
    const colors = ['#FF69B4', '#F43F5E', '#FFB6C1', '#FBBF24', '#34D399', '#A78BFA', '#F472B6'];
    return Array.from({ length: 36 }).map((_, i) => ({
      id: i,
      left: `${(i * 2.8 + (i % 5) * 3) % 98}%`,
      delay: `${(i % 9) * 0.22}s`,
      duration: `${2.2 + (i % 4) * 0.55}s`,
      color: colors[i % colors.length],
      size: 7 + (i % 5) * 2,
      round: i % 3 === 0,
    }));
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute -top-4 block opacity-90"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.round ? p.size : p.size * 1.6}px`,
            backgroundColor: p.color,
            borderRadius: p.round ? '9999px' : '3px',
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}

/** Modal especial de celebración de 7 días de racha */
function CelebrationModal({ isOpen, onClose, streak, quote, onChangeQuote }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-pink-950/45 backdrop-blur-sm p-4">
      <ConfettiOverlay />
      <div className="relative w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#FFF0F5] via-white to-[#FFE4E1] p-6 shadow-2xl border-2 border-[#FFB6C1] animate-pop-in text-center">
        <button
          onClick={onClose}
          aria-label="Cerrar celebración"
          className="absolute right-4 top-4 rounded-full bg-white/80 p-2 text-gray-500 hover:bg-pink-100 hover:text-pink-600 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] px-4 py-1.5 text-xs font-bold text-white shadow-md mb-3">
          <PartyPopper className="w-4 h-4" />
          <span>¡RACHA ESPECIAL DE {streak >= 7 ? streak : 7} DÍAS!</span>
        </div>

        <div className="flex justify-center my-2">
          <KittyMascot mood="celebrate" size={126} />
        </div>

        <div className="relative mt-2 rounded-2xl bg-white p-4 shadow-sm border border-[#FFB6C1]">
          <Sparkles className="w-5 h-5 text-[#FF69B4] absolute -top-2.5 -left-2 bg-white rounded-full p-0.5" />
          <p className="text-lg font-extrabold text-[#374151] leading-snug">
            “{quote}”
          </p>
          <Sparkles className="w-5 h-5 text-[#F43F5E] absolute -bottom-2.5 -right-2 bg-white rounded-full p-0.5" />
        </div>

        <p className="mt-3 text-xs text-gray-600">
          Tu constancia es tu superpoder. ¡Michi está súper orgulloso de tu progreso!
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={onChangeQuote}
            className="w-full rounded-2xl bg-[#FFE4E1] py-2.5 px-4 text-sm font-bold text-[#F43F5E] hover:bg-[#FFB6C1]/40 transition flex items-center justify-center gap-2"
          >
            <Heart className="w-4 h-4 fill-current" />
            Ver otra frase bonita
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-2xl bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] py-3 px-4 text-sm font-extrabold text-white shadow-lg border-b-4 border-[#be123c] active:translate-y-0.5 transition"
          >
            ¡Seguir aprendiendo!
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. PERSISTENCIA EN LOCALSTORAGE
// ============================================================================

const STORAGE_KEY = 'michimath_progress_v1';

const DEFAULT_PROGRESS = {
  streak: 0,
  unlockedLevel: 1,
  completedLevels: [],
  totalSolved: 0,
  totalCorrect: 0,
  unlockedQuotes: [EMPOWERING_QUOTES[0]],
  unlockAllMode: false,
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      unlockedQuotes:
        Array.isArray(parsed.unlockedQuotes) && parsed.unlockedQuotes.length > 0
          ? parsed.unlockedQuotes
          : DEFAULT_PROGRESS.unlockedQuotes,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

// ============================================================================
// 6. COMPONENTE PRINCIPAL DE LA APLICACIÓN
// ============================================================================

export default function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [activeTab, setActiveTab] = useState('learn'); // 'learn' | 'theory' | 'progress'
  const [selectedLevelId, setSelectedLevelId] = useState(() => loadProgress().unlockedLevel || 1);

  // Estado del Reto Diario (Quiz)
  const [quizState, setQuizState] = useState(null);
  // quizState = { levelId, questions, currentIndex, selectedOption, isCorrect, score, finished, unlockedNext }

  // Estado de la burbuja de Michi en la pantalla principal
  const [homeBubble, setHomeBubble] = useState(() => pick(CAT_MESSAGES.welcome));

  // Estado del modal de 7 días
  const [showCelebration, setShowCelebration] = useState(false);
  const [modalQuote, setModalQuote] = useState(EMPOWERING_QUOTES[0]);

  // Estado de tarjetas desplegables en Teoría
  const [expandedTheoryId, setExpandedTheoryId] = useState(1);

  // Confirmación en pantalla para reiniciar progreso (sin window.confirm)
  const [confirmReset, setConfirmReset] = useState(false);

  // Guardar progreso en localStorage cada vez que cambie
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }, [progress]);

  // Nivel máximo accesible actualmente
  const effectiveMaxLevel = progress.unlockAllMode ? 8 : progress.unlockedLevel;

  // Asegurar que el nivel seleccionado siempre esté dentro de los desbloqueados
  useEffect(() => {
    if (selectedLevelId > effectiveMaxLevel) {
      setSelectedLevelId(effectiveMaxLevel);
    }
  }, [effectiveMaxLevel, selectedLevelId]);

  const selectedLevel = useMemo(
    () => LEVELS.find((l) => l.id === selectedLevelId) || LEVELS[0],
    [selectedLevelId]
  );

  // Iniciar Reto Diario de 5 preguntas para el nivel seleccionado
  const startDailyChallenge = useCallback((levelId) => {
    const questions = generateChallengeForLevel(levelId);
    setQuizState({
      levelId,
      questions,
      currentIndex: 0,
      selectedOption: null,
      isCorrect: null,
      score: 0,
      finished: false,
      unlockedNext: false,
      catMessage: pick(CAT_MESSAGES.quizStart),
    });
  }, []);

  // Responder una pregunta en el reto
  const handleSelectOption = (option) => {
    if (!quizState || quizState.selectedOption !== null) return;
    const currentQ = quizState.questions[quizState.currentIndex];
    const correct = option === currentQ.correct;

    setQuizState((prev) => ({
      ...prev,
      selectedOption: option,
      isCorrect: correct,
      score: prev.score + (correct ? 1 : 0),
      catMessage: correct ? pick(CAT_MESSAGES.correct) : pick(CAT_MESSAGES.wrong),
    }));
  };

  // Avanzar a la siguiente pregunta o finalizar reto
  const handleNextQuestion = () => {
    if (!quizState) return;
    const isLast = quizState.currentIndex >= quizState.questions.length - 1;

    if (!isLast) {
      setQuizState((prev) => ({
        ...prev,
        currentIndex: prev.currentIndex + 1,
        selectedOption: null,
        isCorrect: null,
        catMessage: pick(CAT_MESSAGES.quizStart),
      }));
      return;
    }

    // Finalizar reto diario
    const finalScore = quizState.score;
    const passed = finalScore >= 4;
    const levelId = quizState.levelId;

    const newStreak = progress.streak + 1;
    const shouldUnlockNext = passed && levelId === progress.unlockedLevel && progress.unlockedLevel < 8;
    const nextUnlockedLevel = shouldUnlockNext ? progress.unlockedLevel + 1 : progress.unlockedLevel;

    const updatedCompleted =
      passed && !progress.completedLevels.includes(levelId)
        ? [...progress.completedLevels, levelId]
        : progress.completedLevels;

    // Desbloquear una frase motivadora nueva en hitos o al completar niveles
    let updatedQuotes = [...progress.unlockedQuotes];
    if (passed || newStreak % 7 === 0) {
      const lockedQuotes = EMPOWERING_QUOTES.filter((q) => !updatedQuotes.includes(q));
      if (lockedQuotes.length > 0) {
        updatedQuotes.push(lockedQuotes[0]);
      }
    }

    setProgress((prev) => ({
      ...prev,
      streak: newStreak,
      unlockedLevel: nextUnlockedLevel,
      completedLevels: updatedCompleted,
      totalSolved: prev.totalSolved + 5,
      totalCorrect: prev.totalCorrect + finalScore,
      unlockedQuotes: updatedQuotes,
    }));

    if (shouldUnlockNext) {
      setSelectedLevelId(nextUnlockedLevel);
    }

    setQuizState((prev) => ({
      ...prev,
      finished: true,
      unlockedNext: shouldUnlockNext,
      catMessage: passed ? pick(CAT_MESSAGES.quizPass) : pick(CAT_MESSAGES.quizRetry),
    }));

    // Disparar modal especial al llegar a 7 días (o múltiplos de 7)
    if (newStreak > 0 && newStreak % 7 === 0) {
      const chosenQuote = pick(EMPOWERING_QUOTES);
      setModalQuote(chosenQuote);
      setShowCelebration(true);
    }
  };

  // Previsualizar modal de 7 días desde Mi Progreso
  const openCelebrationPreview = () => {
    setModalQuote(pick(EMPOWERING_QUOTES));
    setShowCelebration(true);
  };

  const cycleModalQuote = () => {
    const others = EMPOWERING_QUOTES.filter((q) => q !== modalQuote);
    setModalQuote(pick(others.length ? others : EMPOWERING_QUOTES));
  };

  // Seleccionar un nivel en el mapa
  const handleSelectLevelNode = (level) => {
    const isUnlocked = level.id <= effectiveMaxLevel;
    if (!isUnlocked) {
      setHomeBubble(
        `¡Aún falta un poquito! Completa el Nivel ${level.id - 1} con al menos 4/5 aciertos para desbloquear "${level.shortTitle}".`
      );
      return;
    }
    setSelectedLevelId(level.id);
    setHomeBubble(`¡Excelente elección! Vamos a practicar ${level.shortTitle}.`);
  };

  // Calcular precisión global
  const accuracy =
    progress.totalSolved > 0
      ? Math.round((progress.totalCorrect / progress.totalSolved) * 100)
      : 0;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#FFE4E1] via-[#FFF0F5] to-[#FFE4E1] text-[#374151] flex justify-center font-sans selection:bg-pink-200">
      {/* Estilos personalizados para animaciones suaves */}
      <style>{`
        @keyframes kittyFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes kittyJump {
          0%, 100% { transform: translateY(0px) scale(1); }
          40% { transform: translateY(-10px) scale(1.04); }
          60% { transform: translateY(-6px) scale(1.02); }
        }
        @keyframes confettiFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(540deg); opacity: 0.25; }
        }
        @keyframes popIn {
          0% { transform: scale(0.9); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-kitty-float { animation: kittyFloat 3s ease-in-out infinite; }
        .animate-kitty-jump { animation: kittyJump 0.95s ease-in-out infinite; }
        .animate-confetti { animation: confettiFall linear infinite; }
        .animate-pop-in { animation: popIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      `}</style>

      {/* Marco estilo app móvil nativa */}
      <div className="w-full max-w-md min-h-screen bg-[#FFF0F5] shadow-2xl relative flex flex-col overflow-x-hidden">
        {/* ================================================================
            MODO RETO DIARIO (PANTALLA COMPLETA DE EJERCICIOS)
           ================================================================ */}
        {quizState ? (
          <div className="flex-1 flex flex-col p-4 pb-8 min-h-screen bg-[#FFF0F5]">
            {/* Barra superior del quiz */}
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => setQuizState(null)}
                aria-label="Salir del reto"
                className="p-2 rounded-2xl bg-white text-gray-500 hover:text-[#F43F5E] shadow-sm border border-[#FFE4E1] transition"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Barra de progreso animada */}
              <div className="flex-1 h-4 bg-[#FFE4E1] rounded-full overflow-hidden p-0.5 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] transition-all duration-500 ease-out"
                  style={{
                    width: `${
                      quizState.finished
                        ? 100
                        : ((quizState.currentIndex + (quizState.selectedOption ? 1 : 0)) /
                            quizState.questions.length) *
                          100
                    }%`,
                  }}
                />
              </div>

              <span className="text-xs font-extrabold text-[#F43F5E] bg-white px-2.5 py-1 rounded-xl border border-[#FFB6C1]">
                {quizState.finished
                  ? '5/5'
                  : `${quizState.currentIndex + 1}/${quizState.questions.length}`}
              </span>
            </div>

            {quizState.finished ? (
              /* ---------------- PANTALLA DE RESULTADOS ---------------- */
              <div className="flex-1 flex flex-col items-center justify-center text-center px-2 animate-pop-in">
                <KittyMascot
                  mood={quizState.score >= 4 ? 'celebrate' : 'comfort'}
                  size={130}
                />

                <div className="mt-3 bg-white rounded-3xl p-5 w-full shadow-md border-2 border-[#FFB6C1]">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#F43F5E] bg-[#FFF0F5] px-3 py-1 rounded-full mb-2">
                    Nivel {quizState.levelId} · Reto Diario
                  </span>

                  <h2 className="text-2xl font-extrabold text-[#374151]">
                    {quizState.score >= 4
                      ? '¡Reto Superado!'
                      : '¡Buen Esfuerzo!'}
                  </h2>

                  <p className="text-sm text-gray-600 mt-1">{quizState.catMessage}</p>

                  {/* Tarjetas de puntaje y racha */}
                  <div className="grid grid-cols-2 gap-3 mt-5">
                    <div className="rounded-2xl bg-[#FFF0F5] p-3.5 border border-[#FFB6C1]">
                      <div className="text-xs font-semibold text-gray-500">Aciertos</div>
                      <div className="text-2xl font-extrabold text-[#F43F5E] mt-0.5">
                        {quizState.score} / 5
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#FFE4E1] p-3.5 border border-[#FFB6C1]">
                      <div className="text-xs font-semibold text-gray-500">Racha actual</div>
                      <div className="text-2xl font-extrabold text-[#FF69B4] mt-0.5 flex items-center justify-center gap-1">
                        <Flame className="w-6 h-6 fill-[#FF69B4] text-[#F43F5E]" />
                        {progress.streak}
                      </div>
                    </div>
                  </div>

                  {quizState.unlockedNext && (
                    <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-800 text-sm font-bold flex items-center justify-center gap-2">
                      <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>¡Desbloqueaste el Nivel {quizState.levelId + 1}!</span>
                    </div>
                  )}

                  {quizState.score < 4 && (
                    <p className="mt-3 text-xs text-gray-500">
                      Necesitas al menos 4 aciertos para desbloquear el siguiente nivel. ¡Tu racha igual sumó +1 por practicar hoy!
                    </p>
                  )}
                </div>

                <div className="w-full flex flex-col gap-3 mt-5">
                  <button
                    onClick={() => startDailyChallenge(quizState.levelId)}
                    className="w-full rounded-2xl bg-white py-3.5 px-4 text-sm font-extrabold text-[#F43F5E] border-2 border-[#FFB6C1] hover:bg-[#FFE4E1]/50 transition flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Practicar otro reto de este nivel
                  </button>
                  <button
                    onClick={() => setQuizState(null)}
                    className="w-full rounded-2xl bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] py-3.5 px-4 text-sm font-extrabold text-white shadow-lg border-b-4 border-[#be123c] active:translate-y-0.5 transition"
                  >
                    Volver a la Ruta
                  </button>
                </div>
              </div>
            ) : (
              /* ---------------- PREGUNTA ACTIVA ---------------- */
              (() => {
                const currentQ = quizState.questions[quizState.currentIndex];
                const answered = quizState.selectedOption !== null;
                const kittyMood = !answered
                  ? 'thinking'
                  : quizState.isCorrect
                  ? 'celebrate'
                  : 'comfort';

                return (
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      {/* Mascota + burbuja reactiva */}
                      <div className="flex items-center gap-3 mb-4">
                        <KittyMascot mood={kittyMood} size={74} />
                        <div className="relative flex-1 bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-[#FFB6C1]">
                          <p className="text-xs sm:text-sm font-semibold text-[#374151] leading-snug">
                            {quizState.catMessage}
                          </p>
                        </div>
                      </div>

                      {/* Tarjeta del enunciado */}
                      <div className="bg-white rounded-3xl p-5 shadow-sm border-2 border-[#FFE4E1] mb-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#FF69B4] mb-1.5">
                          Nivel {quizState.levelId} · {LEVELS[quizState.levelId - 1].shortTitle}
                        </div>
                        <p className="text-sm font-semibold text-gray-600 mb-3">
                          {currentQ.question}
                        </p>
                        <div className="rounded-2xl bg-[#FFF0F5] border border-[#FFB6C1] py-4 px-3 text-center">
                          <span className="text-xl sm:text-2xl font-extrabold text-[#374151] tracking-wide break-words">
                            {currentQ.expression}
                          </span>
                        </div>
                      </div>

                      {/* Opciones de respuesta */}
                      <div className="grid grid-cols-1 gap-2.5">
                        {currentQ.options.map((opt, idx) => {
                          const isSelected = quizState.selectedOption === opt;
                          const isRightAnswer = opt === currentQ.correct;

                          let btnStyle =
                            'bg-white border-2 border-[#FFE4E1] text-[#374151] hover:border-[#FF69B4] hover:bg-[#FFF0F5]';
                          if (answered) {
                            if (isRightAnswer) {
                              btnStyle =
                                'bg-emerald-50 border-2 border-emerald-400 text-emerald-900 shadow-sm';
                            } else if (isSelected && !isRightAnswer) {
                              btnStyle =
                                'bg-rose-50 border-2 border-rose-400 text-rose-900';
                            } else {
                              btnStyle =
                                'bg-white/60 border-2 border-gray-100 text-gray-400 opacity-70';
                            }
                          }

                          return (
                            <button
                              key={`${opt}-${idx}`}
                              disabled={answered}
                              onClick={() => handleSelectOption(opt)}
                              className={`w-full text-left rounded-2xl px-4 py-3.5 font-bold text-base transition flex items-center justify-between active:scale-[0.99] ${btnStyle}`}
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                                    answered && isRightAnswer
                                      ? 'bg-emerald-500 text-white'
                                      : answered && isSelected
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-[#FFE4E1] text-[#F43F5E]'
                                  }`}
                                >
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span className="break-words">{opt}</span>
                              </div>
                              {answered && isRightAnswer && (
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                              )}
                              {answered && isSelected && !isRightAnswer && (
                                <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Tarjeta de retroalimentación inmediata + explicación paso a paso */}
                    {answered && (
                      <div
                        className={`mt-5 rounded-3xl p-4 border-2 animate-pop-in ${
                          quizState.isCorrect
                            ? 'bg-emerald-50 border-emerald-300'
                            : 'bg-rose-50 border-rose-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {quizState.isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                          )}
                          <h3
                            className={`font-extrabold text-sm ${
                              quizState.isCorrect ? 'text-emerald-800' : 'text-rose-800'
                            }`}
                          >
                            {quizState.isCorrect
                              ? '¡Respuesta correcta!'
                              : `Respuesta correcta: ${currentQ.correct}`}
                          </h3>
                        </div>

                        <div className="space-y-1.5 text-xs sm:text-sm text-[#374151] bg-white/80 rounded-2xl p-3 border border-white">
                          <div className="font-bold text-[#F43F5E] flex items-center gap-1 text-xs uppercase">
                            <Lightbulb className="w-3.5 h-3.5" />
                            Explicación paso a paso
                          </div>
                          {currentQ.explanation.map((step, i) => (
                            <p key={i} className="leading-relaxed">
                              {step}
                            </p>
                          ))}
                        </div>

                        <button
                          onClick={handleNextQuestion}
                          className={`mt-3.5 w-full rounded-2xl py-3 px-4 text-sm font-extrabold text-white shadow-md transition flex items-center justify-center gap-2 active:translate-y-0.5 ${
                            quizState.isCorrect
                              ? 'bg-emerald-500 border-b-4 border-emerald-700 hover:bg-emerald-600'
                              : 'bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] border-b-4 border-[#be123c]'
                          }`}
                        >
                          <span>
                            {quizState.currentIndex === quizState.questions.length - 1
                              ? 'Ver Resultados'
                              : 'Siguiente Pregunta'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        ) : (
          /* ================================================================
              INTERFAZ PRINCIPAL CON HEADER + 3 PESTAÑAS + NAV INFERIOR
             ================================================================ */
          <>
            {/* Barra superior fija */}
            <header className="sticky top-0 z-30 bg-[#FFF0F5]/95 backdrop-blur-md border-b border-[#FFE4E1] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FF69B4] to-[#F43F5E] flex items-center justify-center text-white shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-base font-extrabold text-[#374151] leading-none">
                    MichiMath
                  </h1>
                  <span className="text-[11px] font-semibold text-[#F43F5E]">
                    Nivel {selectedLevel.id} de 8
                  </span>
                </div>
              </div>

              {/* Contador de Racha Diaria */}
              <button
                onClick={() => setActiveTab('progress')}
                className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-2xl border-2 border-[#FFB6C1] shadow-sm hover:bg-[#FFE4E1]/40 transition"
                title="Tu racha diaria"
              >
                <Flame className="w-4 h-4 text-[#F43F5E] fill-[#FF69B4]" />
                <span className="text-sm font-extrabold text-[#374151]">
                  {progress.streak}
                </span>
                <span className="text-[11px] font-bold text-gray-500">
                  {progress.streak === 1 ? 'día' : 'días'}
                </span>
              </button>
            </header>

            {/* Contenido principal scrolleable */}
            <main className="flex-1 px-4 pt-4 pb-28 overflow-y-auto">
              {/* ------------------------------------------------------------
                  PESTAÑA 1: APRENDER (RUTA DUOLINGO)
                 ------------------------------------------------------------ */}
              {activeTab === 'learn' && (
                <div className="space-y-5">
                  {/* Tarjeta de Mascota + Burbuja */}
                  <div className="bg-white rounded-3xl p-4 shadow-sm border-2 border-[#FFE4E1] flex items-center gap-3">
                    <KittyMascot mood="happy" size={84} />
                    <div className="flex-1">
                      <div className="bg-[#FFF0F5] rounded-2xl rounded-tl-sm p-3 border border-[#FFB6C1]">
                        <p className="text-xs sm:text-sm font-semibold text-[#374151] leading-snug">
                          {homeBubble}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-gray-500 px-1">
                        <span>Nivel activo: #{selectedLevel.id}</span>
                        <span className="text-[#F43F5E]">
                          {progress.completedLevels.length}/8 completados
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tarjeta CTA del Reto Diario del nivel seleccionado */}
                  <div className="rounded-3xl bg-gradient-to-br from-[#FF69B4] to-[#F43F5E] p-5 text-white shadow-lg relative overflow-hidden">
                    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15" />
                    <div className="absolute -left-4 -bottom-6 w-20 h-20 rounded-full bg-white/10" />

                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                          Reto Diario · 5 Preguntas
                        </span>
                        <span className="text-xl">{selectedLevel.emoji}</span>
                      </div>
                      <h2 className="text-lg font-extrabold leading-tight mt-1">
                        {selectedLevel.title}
                      </h2>
                      <p className="text-xs text-pink-100 mt-1 mb-4">
                        {selectedLevel.subtitle}
                      </p>

                      <button
                        onClick={() => startDailyChallenge(selectedLevel.id)}
                        className="w-full rounded-2xl bg-white py-3.5 px-4 text-sm font-extrabold text-[#F43F5E] shadow-md border-b-4 border-pink-200 active:translate-y-0.5 transition flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Comenzar Reto Diario
                      </button>
                    </div>
                  </div>

                  {/* Ruta Vertical de 8 Niveles */}
                  <div className="pt-1 pb-4">
                    <div className="flex items-center justify-between mb-4 px-1">
                      <h3 className="text-sm font-extrabold text-[#374151] uppercase tracking-wide">
                        Tu Ruta de Aprendizaje
                      </h3>
                      {progress.unlockAllMode && (
                        <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                          Modo Prueba Activo
                        </span>
                      )}
                    </div>

                    <div className="relative flex flex-col items-center space-y-5">
                      {/* Línea vertical decorativa central */}
                      <div className="absolute top-6 bottom-6 w-1.5 bg-[#FFE4E1] rounded-full z-0" />

                      {LEVELS.map((level, index) => {
                        const isCompleted = progress.completedLevels.includes(level.id);
                        const isUnlocked = level.id <= effectiveMaxLevel;
                        const isSelected = level.id === selectedLevelId;

                        // Zigzag suave estilo Duolingo
                        const offsetClass =
                          index % 4 === 1
                            ? '-translate-x-8'
                            : index % 4 === 3
                            ? 'translate-x-8'
                            : 'translate-x-0';

                        return (
                          <div
                            key={level.id}
                            className={`relative z-10 flex flex-col items-center transition-transform ${offsetClass}`}
                          >
                            <button
                              onClick={() => handleSelectLevelNode(level)}
                              className={`relative w-20 h-20 rounded-3xl flex flex-col items-center justify-center transition-all active:scale-95 ${
                                isSelected
                                  ? 'bg-gradient-to-b from-[#FF69B4] to-[#F43F5E] text-white shadow-xl border-b-4 border-[#be123c] ring-4 ring-[#FFB6C1]/70 scale-105'
                                  : isCompleted
                                  ? 'bg-white text-[#F43F5E] border-2 border-[#FF69B4] border-b-4 shadow-md'
                                  : isUnlocked
                                  ? 'bg-[#FFE4E1] text-[#374151] border-2 border-[#FFB6C1] border-b-4 shadow-sm'
                                  : 'bg-gray-100 text-gray-400 border-2 border-gray-200 border-b-4 opacity-80'
                              }`}
                            >
                              {!isUnlocked ? (
                                <Lock className="w-6 h-6" />
                              ) : (
                                <>
                                  <span className="text-2xl leading-none">{level.emoji}</span>
                                  <span className="text-[11px] font-extrabold mt-1">
                                    Nivel {level.id}
                                  </span>
                                </>
                              )}

                              {/* Insignia de completado */}
                              {isCompleted && (
                                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow border-2 border-white">
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </span>
                              )}

                              {/* Indicador de seleccionado */}
                              {isSelected && !isCompleted && (
                                <span className="absolute -top-2.5 -right-2 w-7 h-7 rounded-full bg-amber-400 text-white flex items-center justify-center shadow border-2 border-white">
                                  <Star className="w-4 h-4 fill-current" />
                                </span>
                              )}
                            </button>

                            <div className="mt-1.5 text-center max-w-[160px]">
                              <span
                                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full inline-block ${
                                  isSelected
                                    ? 'bg-[#F43F5E] text-white'
                                    : isUnlocked
                                    ? 'bg-white/90 text-[#374151] border border-[#FFE4E1]'
                                    : 'text-gray-400'
                                }`}
                              >
                                {level.shortTitle}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------
                  PESTAÑA 2: TEORÍA (TARJETAS DESPLEGABLES)
                 ------------------------------------------------------------ */}
              {activeTab === 'theory' && (
                <div className="space-y-3.5">
                  <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                    <h2 className="text-lg font-extrabold text-[#374151] flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-[#F43F5E]" />
                      Guía Rápida de Teoría
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Toca cualquier nivel para repasar sus fórmulas clave, trucos y un ejemplo resuelto paso a paso.
                    </p>
                  </div>

                  {LEVELS.map((level) => {
                    const isOpen = expandedTheoryId === level.id;
                    return (
                      <div
                        key={level.id}
                        className="bg-white rounded-3xl border-2 border-[#FFE4E1] shadow-sm overflow-hidden transition"
                      >
                        <button
                          onClick={() => setExpandedTheoryId(isOpen ? null : level.id)}
                          className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-[#FFF0F5]/60 transition"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-10 h-10 rounded-2xl bg-[#FFF0F5] border border-[#FFB6C1] flex items-center justify-center text-xl shrink-0">
                              {level.emoji}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-[#F43F5E]">
                                Nivel {level.id}
                              </div>
                              <div className="text-sm font-extrabold text-[#374151]">
                                {level.shortTitle}
                              </div>
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-5 h-5 text-[#F43F5E]" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-5 pt-1 space-y-3.5 border-t border-[#FFF0F5] animate-pop-in">
                            {/* Fórmulas clave */}
                            <div className="bg-[#FFF0F5] rounded-2xl p-3.5 border border-[#FFB6C1]">
                              <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#F43F5E] mb-2">
                                Fórmulas Clave
                              </h4>
                              <ul className="space-y-1.5">
                                {level.theory.formulas.map((f, i) => (
                                  <li
                                    key={i}
                                    className="text-xs sm:text-sm font-bold text-[#374151] bg-white/80 rounded-xl px-3 py-2 border border-pink-100"
                                  >
                                    {f}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Trucos rápidos */}
                            <div className="bg-[#FFE4E1]/50 rounded-2xl p-3.5 border border-[#FFE4E1]">
                              <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#FF69B4] mb-1.5 flex items-center gap-1">
                                <Lightbulb className="w-3.5 h-3.5" />
                                Trucos de Michi
                              </h4>
                              <ul className="space-y-1.5 text-xs text-gray-700 list-disc pl-4">
                                {level.theory.tricks.map((t, i) => (
                                  <li key={i} className="leading-relaxed">
                                    {t}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Ejemplo resuelto */}
                            <div className="bg-emerald-50/70 rounded-2xl p-3.5 border border-emerald-200">
                              <h4 className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 mb-1.5">
                                Ejemplo Resuelto
                              </h4>
                              <p className="text-xs sm:text-sm font-bold text-[#374151] mb-2">
                                {level.theory.example.problem}
                              </p>
                              <ol className="space-y-1 text-xs text-gray-700 list-decimal pl-4">
                                {level.theory.example.steps.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ol>
                              <div className="mt-2.5 inline-block bg-emerald-100 text-emerald-900 font-extrabold text-xs px-3 py-1 rounded-xl">
                                Respuesta: {level.theory.example.answer}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ------------------------------------------------------------
                  PESTAÑA 3: MI PROGRESO Y BOTONES DE PRUEBA
                 ------------------------------------------------------------ */}
              {activeTab === 'progress' && (
                <div className="space-y-4">
                  {/* Encabezado con Michi */}
                  <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm flex items-center gap-3">
                    <KittyMascot mood="happy" size={76} />
                    <div>
                      <h2 className="text-lg font-extrabold text-[#374151]">
                        Tu Progreso
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Cada día que practicas fortaleces tu pensamiento matemático.
                      </p>
                    </div>
                  </div>

                  {/* Cuadrícula de Estadísticas */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                        <Flame className="w-4 h-4 text-[#F43F5E] fill-[#FF69B4]" />
                        Racha Actual
                      </div>
                      <div className="text-2xl font-extrabold text-[#F43F5E] mt-1">
                        {progress.streak} {progress.streak === 1 ? 'día' : 'días'}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Próximo premio: {7 - (progress.streak % 7)} d
                      </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                        <Target className="w-4 h-4 text-[#FF69B4]" />
                        Precisión
                      </div>
                      <div className="text-2xl font-extrabold text-[#374151] mt-1">
                        {accuracy}%
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {progress.totalCorrect} de {progress.totalSolved} bien
                      </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Ejercicios
                      </div>
                      <div className="text-2xl font-extrabold text-[#374151] mt-1">
                        {progress.totalSolved}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Total resueltos
                      </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                        <Award className="w-4 h-4 text-amber-500" />
                        Niveles
                      </div>
                      <div className="text-2xl font-extrabold text-[#374151] mt-1">
                        {progress.completedLevels.length} / 8
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Completados
                      </div>
                    </div>
                  </div>

                  {/* Galería de Frases Motivadoras Desbloqueadas */}
                  <div className="bg-white rounded-3xl p-4 border-2 border-[#FFE4E1] shadow-sm">
                    <h3 className="text-sm font-extrabold text-[#374151] flex items-center gap-2 mb-3">
                      <Heart className="w-4 h-4 text-[#F43F5E] fill-[#FF69B4]" />
                      Frases de Michi Desbloqueadas ({progress.unlockedQuotes.length}/{EMPOWERING_QUOTES.length})
                    </h3>
                    <div className="space-y-2">
                      {EMPOWERING_QUOTES.map((quote, idx) => {
                        const unlocked = progress.unlockedQuotes.includes(quote);
                        return (
                          <div
                            key={idx}
                            className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2.5 ${
                              unlocked
                                ? 'bg-[#FFF0F5] text-[#374151] border border-[#FFB6C1]'
                                : 'bg-gray-50 text-gray-400 border border-gray-100'
                            }`}
                          >
                            {unlocked ? (
                              <Sparkles className="w-4 h-4 text-[#FF69B4] shrink-0" />
                            ) : (
                              <Lock className="w-4 h-4 text-gray-300 shrink-0" />
                            )}
                            <span>
                              {unlocked
                                ? `“${quote}”`
                                : 'Completa niveles o rachas para desbloquear'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sección de Herramientas y Botones de Prueba */}
                  <div className="bg-white rounded-3xl p-4 border-2 border-[#FFB6C1] shadow-sm space-y-3.5">
                    <h3 className="text-sm font-extrabold text-[#F43F5E] flex items-center gap-2">
                      <PartyPopper className="w-4 h-4" />
                      Controles de Prueba
                    </h3>

                    {/* Botón para previsualizar el modal de 7 días */}
                    <button
                      onClick={openCelebrationPreview}
                      className="w-full rounded-2xl bg-gradient-to-r from-[#FF69B4] to-[#F43F5E] py-3 px-4 text-xs sm:text-sm font-extrabold text-white shadow-md border-b-4 border-[#be123c] active:translate-y-0.5 transition flex items-center justify-center gap-2"
                    >
                      <PartyPopper className="w-4 h-4" />
                      Previsualizar Celebración de 7 Días
                    </button>

                    {/* Interruptor: Desbloquear todos los niveles */}
                    <div className="flex items-center justify-between bg-[#FFF0F5] rounded-2xl p-3.5 border border-[#FFE4E1]">
                      <div className="pr-3">
                        <div className="text-xs sm:text-sm font-bold text-[#374151]">
                          Desbloquear todos los niveles
                        </div>
                        <div className="text-[11px] text-gray-500">
                          Prueba cualquier tema del 1 al 8 al instante
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={progress.unlockAllMode}
                        onClick={() =>
                          setProgress((prev) => ({
                            ...prev,
                            unlockAllMode: !prev.unlockAllMode,
                          }))
                        }
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                          progress.unlockAllMode ? 'bg-[#F43F5E]' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                            progress.unlockAllMode ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Botón opcional de reinicio seguro (sin window.confirm) */}
                    {!confirmReset ? (
                      <button
                        onClick={() => setConfirmReset(true)}
                        className="w-full text-center text-xs font-semibold text-gray-400 hover:text-rose-500 py-1 transition"
                      >
                        Reiniciar progreso guardado
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-center space-y-2">
                        <p className="text-xs font-bold text-rose-700">
                          ¿Segura que quieres reiniciar tu racha y niveles?
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirmReset(false)}
                            className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-gray-600 border border-gray-200"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => {
                              setProgress(DEFAULT_PROGRESS);
                              setSelectedLevelId(1);
                              setConfirmReset(false);
                              setHomeBubble('¡Empezamos de cero con toda la energía!');
                            }}
                            className="flex-1 rounded-xl bg-rose-500 py-2 text-xs font-bold text-white"
                          >
                            Sí, reiniciar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </main>

            {/* Barra de Navegación Inferior Fija (3 Pestañas optimizadas para el pulgar) */}
            <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-white/95 backdrop-blur-md border-t-2 border-[#FFE4E1] px-3 py-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(255,105,180,0.12)]">
              <button
                onClick={() => setActiveTab('learn')}
                className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl transition ${
                  activeTab === 'learn'
                    ? 'bg-[#FFF0F5] text-[#F43F5E]'
                    : 'text-gray-400 hover:text-[#FF69B4]'
                }`}
              >
                <Compass className="w-6 h-6" />
                <span className="text-[11px] font-extrabold mt-0.5">Aprender</span>
              </button>

              <button
                onClick={() => setActiveTab('theory')}
                className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl transition ${
                  activeTab === 'theory'
                    ? 'bg-[#FFF0F5] text-[#F43F5E]'
                    : 'text-gray-400 hover:text-[#FF69B4]'
                }`}
              >
                <BookOpen className="w-6 h-6" />
                <span className="text-[11px] font-extrabold mt-0.5">Teoría</span>
              </button>

              <button
                onClick={() => setActiveTab('progress')}
                className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl transition ${
                  activeTab === 'progress'
                    ? 'bg-[#FFF0F5] text-[#F43F5E]'
                    : 'text-gray-400 hover:text-[#FF69B4]'
                }`}
              >
                <Trophy className="w-6 h-6" />
                <span className="text-[11px] font-extrabold mt-0.5">Mi Progreso</span>
              </button>
            </nav>
          </>
        )}

        {/* Modal Especial de Celebración (7 días de racha) */}
        <CelebrationModal
          isOpen={showCelebration}
          onClose={() => setShowCelebration(false)}
          streak={progress.streak}
          quote={modalQuote}
          onChangeQuote={cycleModalQuote}
        />
      </div>
    </div>
  );
}