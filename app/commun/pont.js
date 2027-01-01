// Passerelle entre un jeu et la boîte. Un jeu n'a besoin que de : Pont.debut(), Pont.fin({...}), Pont.garder(), Pont.reprendre().
(() => {
  const id = location.pathname.split('/').filter(Boolean).slice(-2)[0];
  const boite = (() => { try { return window.parent !== window && window.parent.Boite || null; } catch { return null; } })();
  const cle = 'anijos-jeu-' + id;
  window.Pont = {
    id, boite,
    /** Une nouvelle partie commence. */
    debut() { boite?.debut(id); },
    /** Une partie se termine. gagne : true, false ou null (sans vainqueur) ; score : nombre ; bonus : points d'expérience en plus. */
    fin(r = {}) { boite?.fin(id, r); },
    /** Range la partie en cours (null pour l'effacer). */
    garder(v) { if (boite) return boite.garder(id, v); try { v === null ? localStorage.removeItem(cle) : localStorage.setItem(cle, JSON.stringify(v)); } catch { } },
    reprendre() { if (boite) return boite.reprendre(id); try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } },
    retour() { if (boite) boite.fermer(); else location.href = '../../index.html'; },
    get son() { return boite ? boite.reglages.son : localStorage.getItem('anijos-son') !== 'non'; },
    set son(v) { if (boite) boite.reglerSon(v); else localStorage.setItem('anijos-son', v ? 'oui' : 'non'); },
    get nom() { return boite?.nom || 'Vous'; },
    get avatar() { return boite?.avatar || 'mamie'; },
    get enLigne() { return navigator.onLine; }
  };
})();
