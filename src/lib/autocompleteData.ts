import type { AutocompleteItem } from './types';

export const CPP_COMPLETIONS: readonly AutocompleteItem[] = [
  {
    label: 'cout',
    insertText: 'cout << "" << endl;',
    cursorOffset: 9,
    kind: 'std',
    detail: 'Salida estandar con salto de linea'
  },
  {
    label: 'cin',
    insertText: 'cin >> ',
    kind: 'std',
    detail: 'Lectura desde entrada estandar'
  },
  {
    label: 'endl',
    insertText: 'endl;',
    kind: 'std',
    detail: 'Salto de linea y vaciado de buffer'
  },
  {
    label: 'main',
    insertText: 'int main() {\n    \n    return 0;\n}',
    cursorOffset: 18,
    kind: 'snippet',
    detail: 'Funcion principal int main()'
  },
  {
    label: 'for',
    insertText: 'for (int i = 0; i < n; i++) {\n    \n}',
    cursorOffset: 34,
    kind: 'snippet',
    detail: 'Bucle for indexado'
  },
  {
    label: 'forr',
    insertText: 'for (auto item : coleccion) {\n    \n}',
    cursorOffset: 34,
    kind: 'snippet',
    detail: 'Bucle for basado en rango'
  },
  {
    label: 'while',
    insertText: 'while () {\n    \n}',
    cursorOffset: 7,
    kind: 'snippet',
    detail: 'Bucle condicional while'
  },
  {
    label: 'dowhile',
    insertText: 'do {\n    \n} while ();',
    cursorOffset: 9,
    kind: 'snippet',
    detail: 'Bucle do-while'
  },
  {
    label: 'if',
    insertText: 'if () {\n    \n}',
    cursorOffset: 4,
    kind: 'snippet',
    detail: 'Condicional if'
  },
  {
    label: 'ifelse',
    insertText: 'if () {\n    \n} else {\n    \n}',
    cursorOffset: 4,
    kind: 'snippet',
    detail: 'Condicional if / else'
  },
  {
    label: 'switch',
    insertText: 'switch () {\n    case 1:\n        break;\n    default:\n        break;\n}',
    cursorOffset: 8,
    kind: 'snippet',
    detail: 'Selector multiple switch'
  },
  {
    label: 'class',
    insertText: 'class Nombre {\nprivate:\n    \npublic:\n    \n};',
    cursorOffset: 6,
    kind: 'snippet',
    detail: 'Definicion de clase POO'
  },
  {
    label: '#include <iostream>',
    insertText: '#include <iostream>',
    kind: 'std',
    detail: 'Cabecera de entrada y salida'
  },
  {
    label: '#include <string>',
    insertText: '#include <string>',
    kind: 'std',
    detail: 'Cabecera para cadenas std::string'
  },
  {
    label: '#include <vector>',
    insertText: '#include <vector>',
    kind: 'std',
    detail: 'Cabecera para arreglos dinamicos'
  },
  {
    label: '#include <algorithm>',
    insertText: '#include <algorithm>',
    kind: 'std',
    detail: 'Algoritmos sort, min, max, reverse'
  },
  {
    label: '#include <cmath>',
    insertText: '#include <cmath>',
    kind: 'std',
    detail: 'Funciones matematicas sqrt, pow, abs'
  },
  {
    label: 'using namespace std;',
    insertText: 'using namespace std;',
    kind: 'keyword',
    detail: 'Espacio de nombres estandar'
  },
  {
    label: 'int',
    insertText: 'int ',
    kind: 'type',
    detail: 'Entero con signo de 32 bits'
  },
  {
    label: 'double',
    insertText: 'double ',
    kind: 'type',
    detail: 'Punto flotante de doble precision'
  },
  {
    label: 'float',
    insertText: 'float ',
    kind: 'type',
    detail: 'Punto flotante de precision simple'
  },
  {
    label: 'string',
    insertText: 'string ',
    kind: 'type',
    detail: 'Cadena de texto dinamica'
  },
  {
    label: 'bool',
    insertText: 'bool ',
    kind: 'type',
    detail: 'Tipo booleano true / false'
  },
  {
    label: 'char',
    insertText: 'char ',
    kind: 'type',
    detail: 'Caracter individual'
  },
  {
    label: 'void',
    insertText: 'void ',
    kind: 'type',
    detail: 'Tipo vacio sin valor de retorno'
  },
  {
    label: 'auto',
    insertText: 'auto ',
    kind: 'type',
    detail: 'Deduccion automatica de tipo'
  },
  {
    label: 'const',
    insertText: 'const ',
    kind: 'keyword',
    detail: 'Calificador de valor inmutable'
  },
  {
    label: 'vector',
    insertText: 'vector<int> ',
    cursorOffset: 7,
    kind: 'std',
    detail: 'Contenedor dinamico std::vector'
  },
  {
    label: 'push_back',
    insertText: 'push_back()',
    cursorOffset: 10,
    kind: 'std',
    detail: 'Agrega un elemento al final del vector'
  },
  {
    label: 'pop_back',
    insertText: 'pop_back();',
    kind: 'std',
    detail: 'Elimina el ultimo elemento del vector'
  },
  {
    label: 'size',
    insertText: 'size()',
    kind: 'std',
    detail: 'Cantidad de elementos del contenedor'
  },
  {
    label: 'sort',
    insertText: 'sort(v.begin(), v.end());',
    cursorOffset: 5,
    kind: 'std',
    detail: 'Ordena un rango de menor a mayor'
  },
  {
    label: 'sqrt',
    insertText: 'sqrt()',
    cursorOffset: 5,
    kind: 'std',
    detail: 'Raiz cuadrada'
  },
  {
    label: 'pow',
    insertText: 'pow(, )',
    cursorOffset: 4,
    kind: 'std',
    detail: 'Potencia pow(base, exponente)'
  },
  {
    label: 'return',
    insertText: 'return 0;',
    kind: 'keyword',
    detail: 'Retorno de funcion'
  },
  {
    label: 'public:',
    insertText: 'public:\n    ',
    kind: 'keyword',
    detail: 'Seccion publica de una clase'
  },
  {
    label: 'private:',
    insertText: 'private:\n    ',
    kind: 'keyword',
    detail: 'Seccion privada de una clase'
  },
  {
    label: 'nullptr',
    insertText: 'nullptr',
    kind: 'keyword',
    detail: 'Puntero nulo seguro en C++17'
  },
  {
    label: 'true',
    insertText: 'true',
    kind: 'keyword',
    detail: 'Valor booleano verdadero'
  },
  {
    label: 'false',
    insertText: 'false',
    kind: 'keyword',
    detail: 'Valor booleano falso'
  },
  {
    label: 'break',
    insertText: 'break;',
    kind: 'keyword',
    detail: 'Interrumpe el bucle o switch actual'
  },
  {
    label: 'continue',
    insertText: 'continue;',
    kind: 'keyword',
    detail: 'Salta a la siguiente iteracion'
  }
];

const BUILTIN_SET = new Set(CPP_COMPLETIONS.map((item) => item.label));

export function extractLocalSymbols(code: string): AutocompleteItem[] {
  const found = new Map<string, AutocompleteItem>();
  const declRegex =
    /\b(?:int|double|float|string|bool|char|auto|void|class|struct)\s+(?:\*|&)?\s*([a-zA-Z_][a-zA-Z0-9_]*)/g;

  let match: RegExpExecArray | null = declRegex.exec(code);
  while (match !== null) {
    const name = match[1];
    if (name && name !== 'main' && !BUILTIN_SET.has(name) && !found.has(name)) {
      found.set(name, {
        label: name,
        insertText: name,
        kind: 'local',
        detail: 'Identificador declarado en este archivo'
      });
    }
    match = declRegex.exec(code);
  }

  return Array.from(found.values());
}
