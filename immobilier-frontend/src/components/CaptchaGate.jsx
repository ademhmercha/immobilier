import { useEffect, useRef, useState } from 'react';
import captchaService from '../services/captchaService';

// Simple loader for external script
function loadScriptWithFallback() {
  const hosts = [
    'https://static.geetest.com/v4/gt4.js',
    'https://static1.geetest.com/v4/gt4.js',
    'https://static2.geetest.com/v4/gt4.js',
  ];
  const existing = document.querySelector('script[data-gt4]');
  if (existing) {
    return Promise.resolve();
  }
  const tryHost = (index) => new Promise((resolve, reject) => {
    if (index >= hosts.length) return reject(new Error('Impossible de charger le SDK Geetest'));
    const src = hosts[index];
    const withBust = `${src}?t=${Date.now()}`;
    const s = document.createElement('script');
    s.src = withBust;
    s.async = true;
    s.defer = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-gt4', '1');
    let done = false;
    const cleanup = () => {
      s.onload = null;
      s.onerror = null;
    };
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      if (s.parentNode) s.parentNode.removeChild(s);
      // Try next host
      tryHost(index + 1).then(resolve).catch(reject);
    }, 4000);
    s.onload = () => {
      if (done) return;
      done = true;
      cleanup();
      clearTimeout(timer);
      resolve();
    };
    s.onerror = () => {
      if (done) return;
      done = true;
      cleanup();
      clearTimeout(timer);
      if (s.parentNode) s.parentNode.removeChild(s);
      // Try next host
      tryHost(index + 1).then(resolve).catch(reject);
    };
    document.head.appendChild(s);
  });
  return tryHost(0);
}

export default function CaptchaGate({ onPassed }) {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const captchaObjRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        setLoading(true);
        // 1) Load Geetest v4 SDK (try multiple CDNs)
        await loadScriptWithFallback();
        if (cancelled) return;
        // 2) Get public captcha_id from backend
        const { captcha_id } = await captchaService.register();
        if (!captcha_id) throw new Error('captcha_id manquant');
        // 3) Initialize Geetest
        // global function provided by gt4.js
        // window.initGeetest4({ captchaId: captcha_id, product: 'popup' }, (captchaObj) => {...})
        // wait a tick in case script is slow to attach
        let tries = 0;
        while (typeof window.initGeetest4 !== 'function' && tries < 10) {
          // wait 200ms and retry up to 2s total
          // eslint-disable-next-line no-await-in-loop
          await new Promise(r => setTimeout(r, 200));
          tries += 1;
        }
        if (typeof window.initGeetest4 !== 'function') {
          throw new Error('Geetest SDK non chargé');
        }
        window.initGeetest4({
          captchaId: captcha_id,
          product: 'popup',
          riskType: 'slide',
          lang: 'fr',
        }, (captchaObj) => {
          if (cancelled) return;
          captchaObjRef.current = captchaObj;
          setLoading(false);
          // Open popup immediately
          captchaObj.showBox();
          captchaObj.onSuccess(async () => {
            try {
              const result = captchaObj.getValidate();
              // result: { lot_number, captcha_output, pass_token, gen_time }
              const payload = {
                captcha_id,
                lot_number: result.lot_number,
                captcha_output: result.captcha_output,
                pass_token: result.pass_token,
                gen_time: result.gen_time,
              };
              const resp = await captchaService.validate(payload);
              if (resp && resp.success) {
                onPassed?.();
              } else {
                setError('Vérification échouée, réessayez.');
                captchaObj.reset();
                captchaObj.showBox();
              }
            } catch (e) {
              setError('Erreur serveur, réessayez.');
              captchaObj.reset();
              captchaObj.showBox();
            }
          });
          captchaObj.onError(() => {
            setError('Erreur de captcha');
          });
          captchaObj.onClose(() => {
            // If user closes without solving, reopen
            if (!cancelled) {
              setTimeout(() => captchaObj.showBox(), 200);
            }
          });
        });
      } catch (e) {
        console.error(e);
        setError(e.message || 'Erreur de chargement du captcha');
        setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [onPassed]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <div className="text-center">
        <h1 className="text-xl font-semibold mb-2">Vérification de sécurité</h1>
        <p className="text-gray-600 mb-4">Merci de compléter le captcha pour continuer.</p>
        {loading && (
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        )}
        {error && (
          <div className="text-red-600 text-sm mt-2">
            {error}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  // cleanup old script tag to force reload
                  const old = document.querySelector('script[data-gt4]');
                  if (old && old.parentNode) old.parentNode.removeChild(old);
                  // slight delay then re-init
                  setTimeout(() => {
                    // trigger effect by updating a dummy state: use timestamp in url bust inside loader
                    // simplest: reload page in dev to reset SW cache issues
                    if (typeof window !== 'undefined') window.location.reload();
                  }, 150);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Réessayer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
