import { useEffect, useState } from 'react';

/** El valor, 250 ms después del último cambio: para consultar a la API mientras se escribe sin pedir en cada tecla */
export function useEnPausa<T extends object | string>(valor: T, ms = 250): T {
  const texto = JSON.stringify(valor);
  const [quieto, setQuieto] = useState(texto);
  useEffect(() => {
    const t = setTimeout(() => setQuieto(texto), ms);
    return () => clearTimeout(t);
  }, [texto, ms]);
  return JSON.parse(quieto) as T;
}
