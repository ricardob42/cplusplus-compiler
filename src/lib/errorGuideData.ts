import type { ActiveErrorInfo, ErrorGuideEntry } from './types';

export const ERROR_GUIDE_ENTRIES: readonly ErrorGuideEntry[] = [
  {
    id: 'missing-semicolon',
    category: 'sintaxis',
    title: "Falta punto y coma ';' al final de una instruccion",
    pattern: /Se esperaba ';'/i,
    typicalError: "Se esperaba ';' pero se encontro '...'",
    cause:
      'En C++, cada sentencia o declaracion debe terminar con punto y coma (;). Cuando falta en una linea, el compilador suele reportar el error en la linea siguiente.',
    solutionSteps: [
      'Revisa tanto la linea marcada como la linea inmediatamente anterior.',
      'Verifica que todas las lineas de cout, cin, asignaciones y declaraciones terminen en ;.',
      'Asegurate de que las llaves de cierre de una class o struct tambien terminen con };.'
    ],
    badCode: `int meses
cin >> meses;`,
    fixedCode: `int meses;
cin >> meses;`
  },
  {
    id: 'undeclared-ident',
    category: 'variables',
    title: 'Variable o identificador no declarado',
    pattern: /no declarad[oa]/i,
    typicalError: "Variable no declarada: 'suma' / Identificador no declarado",
    cause:
      'Estas usando una variable, funcion o clase antes de declararla, o escribiste el nombre con mayusculas/minusculas distintas (C++ distingue suma de Suma).',
    solutionSteps: [
      'Declara la variable con su tipo (int, double, string) antes de usarla.',
      'Comprueba que el nombre este escrito exactamente igual en todas partes.',
      'Si usas funciones como sort o vector, incluye su cabecera (#include <vector>).'
    ],
    badCode: `cout << total << endl;
int total = 0;`,
    fixedCode: `int total = 0;
cout << total << endl;`
  },
  {
    id: 'array-out-of-bounds',
    category: 'arreglos',
    title: 'Indice fuera de rango en arreglos o vectores',
    pattern: /fuera de rango/i,
    typicalError: 'Indice fuera de rango: N',
    cause:
      'Los arreglos de tamano N se indexan desde 0 hasta N - 1. Acceder a gastos[N] o usar <= en lugar de < en el bucle for lee una posicion que no existe.',
    solutionSteps: [
      'En los bucles for, usa la condicion i < N (nunca i <= N).',
      'Para consultar el ultimo elemento, usa arreglo[N - 1] en lugar de arreglo[N].',
      'Declara el arreglo despues de leer N con cin >> N y valida que N sea mayor que 0.'
    ],
    badCode: `double gastos[5];
for (int i = 0; i <= 5; i++) {
    cin >> gastos[i];
}`,
    fixedCode: `double gastos[5];
for (int i = 0; i < 5; i++) {
    cin >> gastos[i];
}`
  },
  {
    id: 'uninitialized-var',
    category: 'variables',
    title: 'Acumulador o arreglo usado antes de inicializar',
    pattern: /inicializ|desreferencia|invalido/i,
    typicalError: 'Resultados basura o tamano de arreglo indefinido',
    cause:
      'En C++, una variable local como int suma; no empieza en 0 automaticamente, y declarar double gastos[meses]; antes de leer cin >> meses usa un valor indeterminado.',
    solutionSteps: [
      'Inicializa siempre los acumuladores en cero: int suma = 0;.',
      'Primero lee la cantidad con cin >> meses;, valida if (meses <= 0), y recien despues declara el arreglo o vector.',
      'Si calculas un promedio decimal, convierte al menos un operando: (double)suma / meses.'
    ],
    badCode: `int meses;
double gastos[meses];
int suma;
cin >> meses;`,
    fixedCode: `int meses = 0;
int suma = 0;
cin >> meses;
if (meses > 0) {
    vector<double> gastos(meses);
}`
  },
  {
    id: 'div-by-zero',
    category: 'ejecucion',
    title: 'Division o modulo por cero',
    pattern: /por cero/i,
    typicalError: 'Division por cero / Modulo por cero',
    cause:
      'El denominador de una operacion / o % tomo el valor 0 durante la ejecucion (por ejemplo, al dividir entre meses cuando el usuario ingreso 0).',
    solutionSteps: [
      'Valida con un if (divisor == 0) antes de ejecutar la division.',
      'Muestra un mensaje claro y termina o solicita el dato nuevamente.',
      'Recuerda que en C++, int / int descarta decimales; usa double si necesitas decimales.'
    ],
    badCode: `double promedio = sumat / meses;`,
    fixedCode: `if (meses > 0) {
    double promedio = (double)sumat / meses;
}`
  },
  {
    id: 'private-access',
    category: 'poo',
    title: 'Acceso denegado a miembro privado de una clase',
    pattern: /Acceso denegado|privado/i,
    typicalError: "Acceso denegado: 'atributo' es privado en Clase",
    cause:
      'Intentaste leer o modificar directamente desde main() un atributo o metodo declarado bajo la seccion private: de una clase.',
    solutionSteps: [
      'Crea metodos publicos (getters y setters) dentro de public: para interactuar con el atributo.',
      'O mueve el metodo que necesitas invocar a la seccion public: de la clase.'
    ],
    badCode: `class Cuenta {
private:
    double saldo = 100;
};
int main() {
    Cuenta c;
    cout << c.saldo;
}`,
    fixedCode: `class Cuenta {
private:
    double saldo = 100;
public:
    double getSaldo() { return saldo; }
};`
  },
  {
    id: 'unclosed-string',
    category: 'sintaxis',
    title: 'Cadena de texto o caracter sin cerrar',
    pattern: /sin cerrar|char invalido/i,
    typicalError: 'Cadena sin cerrar / Literal char invalido',
    cause:
      'Falta una comilla doble " al final de un texto en cout, o usaste comillas simples para varios caracteres (las comillas simples son solo para un char).',
    solutionSteps: [
      'Usa comillas dobles "Texto" para cadenas de texto.',
      'Usa comillas simples solo para un unico caracter, por ejemplo 'A'.',
      'Si necesitas escribir comillas dentro de un texto, escapalas con \".'
    ],
    badCode: `cout << "Hola mundo << endl;`,
    fixedCode: `cout << "Hola mundo" << endl;`
  },
  {
    id: 'missing-main',
    category: 'sintaxis',
    title: 'Falta la funcion principal int main()',
    pattern: /int main/i,
    typicalError: 'No se encontro la funcion de entrada int main()',
    cause:
      'Todo programa ejecutable en C++ necesita exactamente una funcion int main() como punto de inicio.',
    solutionSteps: [
      'Agrega int main() { ... return 0; } en tu archivo activo.',
      'Verifica que el nombre este en minusculas (main, no Main).'
    ],
    badCode: `void inicio() {
    cout << "Hola";
}`,
    fixedCode: `int main() {
    cout << "Hola";
    return 0;
}`
  },
  {
    id: 'infinite-loop',
    category: 'ejecucion',
    title: 'Bucle infinito o limite de operaciones alcanzado',
    pattern: /Limite de seguridad|Desbordamiento de pila/i,
    typicalError: 'Limite de seguridad alcanzado / Desbordamiento de pila',
    cause:
      'Un bucle while o for nunca cumple su condicion de salida, o una funcion recursiva no tiene caso base que la detenga.',
    solutionSteps: [
      'En bucles while, confirma que la variable de control cambie dentro del bloque (por ejemplo i++).',
      'En funciones recursivas, coloca primero el if del caso base con su return.'
    ],
    badCode: `int i = 0;
while (i < 5) {
    cout << i << endl;
}`,
    fixedCode: `int i = 0;
while (i < 5) {
    cout << i << endl;
    i++;
}`
  }
];

export function diagnoseError(error: ActiveErrorInfo | null): ErrorGuideEntry | null {
  if (!error) return null;
  const normalized = error.message
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  for (const entry of ERROR_GUIDE_ENTRIES) {
    if (entry.pattern.test(normalized) || entry.pattern.test(error.message)) {
      return entry;
    }
  }
  return null;
}
