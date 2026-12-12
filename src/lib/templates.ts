import type { TemplateKey } from './types';

export const DEFAULT_NEW_FILE_TEMPLATE = `#include <iostream>
using namespace std;

int main() {
    cout << "Listo para programar en C++17" << endl;
    return 0;
}`;

export const PRESET_TEMPLATES: Record<Exclude<TemplateKey, 'custom'>, string> = {
  hello: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string nombre;
    int edad;

    cout << "Ingresa tu nombre: ";
    cin >> nombre;
    cout << "Ingresa tu edad: ";
    cin >> edad;

    cout << "\nHola, " << nombre << ". En 5 anos tendras " << (edad + 5) << " anos." << endl;
    return 0;
}`,
  poo: `#include <iostream>
#include <string>
using namespace std;

class NodoSistema {
private:
    string identificador;
    double cargaActual;

public:
    NodoSistema(string id, double carga) {
        identificador = id;
        cargaActual = carga;
    }

    void ajustarCarga(double delta) {
        cargaActual += delta;
        if (cargaActual < 0) cargaActual = 0;
    }

    void mostrarEstado() {
        cout << "Nodo [" << identificador << "] - Carga: " << cargaActual << "%" << endl;
    }
};

int main() {
    NodoSistema primario("NODO-01", 42.5);
    primario.mostrarEstado();
    primario.ajustarCarga(18.0);
    primario.mostrarEstado();
    return 0;
}`,
  vectors: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> datos = {34, 7, 23, 32, 5, 62};
    datos.push_back(14);

    sort(datos.begin(), datos.end());

    cout << "Elementos ordenados (" << datos.size() << "): ";
    for (int x : datos) {
        cout << x << " ";
    }
    cout << endl;
    return 0;
}`,
  pointers: `#include <iostream>
using namespace std;

void intercambiar(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

int main() {
    int x = 10, y = 99;
    int* ptr = &x;

    cout << "Antes - x: " << x << ", y: " << y << ", *ptr: " << *ptr << endl;
    intercambiar(x, y);
    *ptr += 5;
    cout << "Despues - x: " << x << ", y: " << y << endl;
    return 0;
}`
};
