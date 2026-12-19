// Nome curto do aparelho para o registro de partidas: tipo + modelo (quando o navegador conta) + navegador.
// Nada de identificador único: só o que já vem no "user agent" de qualquer site.

export function aparelho(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
  const tipo = /\bAFT\w*|Silk/.test(ua) ? 'Fire TV'
    : /Android TV|AndroidTV|BRAVIA|SmartTV|SMART-TV|Tizen|Web0S|webOS|CrKey/i.test(ua) ? 'Smart TV'
      : /iPhone/.test(ua) ? 'iPhone'
        : /iPad/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1) ? 'iPad'
          : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Celular Android' : 'Tablet Android')
            : /Windows/.test(ua) ? 'Computador Windows'
              : /Macintosh/.test(ua) ? 'Mac'
                : /CrOS/.test(ua) ? 'Chromebook'
                  : /Linux/.test(ua) ? 'Computador Linux' : 'Outro';
  // o Chrome novo esconde o modelo ("K"); o Samsung Internet e outros ainda mostram
  const m = ua.match(/Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build|\))/i);
  const modelo = m && m[1] && m[1] !== 'K' ? ` ${m[1].trim()}` : '';
  const nav = /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Silk/.test(ua) ? 'Silk'
      : /Edg\//.test(ua) ? 'Edge'
        : /OPR\//.test(ua) ? 'Opera'
          : /Firefox|FxiOS/.test(ua) ? 'Firefox'
            : /CriOS|Chrome/.test(ua) ? 'Chrome'
              : /Safari/.test(ua) ? 'Safari' : '';
  return `${tipo}${modelo}${nav ? ` · ${nav}` : ''}`.slice(0, 80);
}
