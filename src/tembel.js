// Pahalı bir kurulumu ilk ihtiyaçta bir kez çalıştırır; hata olursa sonraki çağrı yeniden dener.
export function birKez(yukle) {
  let soz = null;
  return () => {
    if (!soz) {
      soz = Promise.resolve()
        .then(yukle)
        .catch((hata) => {
          soz = null;
          throw hata;
        });
    }
    return soz;
  };
}
