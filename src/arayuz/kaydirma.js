// V2 cok-gorunumlu yapida kaydirma-temelli Lenis/ScrollTrigger kaldirildi.
// Geriye donuk uyumluluk icin hafif sarmalayici.

export function kaydirmaKur({ yonlendirme } = {}) {
  return {
    lenis: null,
    bolumeGit(capa) {
      yonlendirme?.bolumeGit?.(capa);
    },
    yenile() {},
    sahneyiEsitle() {},
    metinStilleriniTemizle() {},
    durdur() {
      yonlendirme?.durdur?.();
    },
    surdur() {
      yonlendirme?.surdur?.();
    },
  };
}
