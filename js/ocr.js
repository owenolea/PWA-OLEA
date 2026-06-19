/**
 * scanjrs — Mdulo de OCR y Cámara
 * Encapsulado en IIFE, optimizado y con menos líneas de código.
 */
(function (global) {
  'use strict';

  let stream = null, video = null, modal = null, worker = null;

  global.moduloOcr = {
    iniciarCamara: function (videoEl, modalEl, onSuccess, onError) {
      video = videoEl; modal = modalEl;
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      }).then(function (s) {
        stream = s; video.srcObject = s; video.setAttribute('playsinline', 'true'); video.play();
        modal.classList.add('activo');
        if (onSuccess) onSuccess();
      }).catch(function (err) {
        if (onError) onError('Fallo al abrir cámara trasera. Asegúrese de otorgar los permisos.');
      });
    },

    detenerCamara: function () {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        stream = null;
      }
      if (video) video.srcObject = null;
      if (modal) modal.classList.remove('activo');
    },

    capturarFotograma: function () {
      if (!video || !stream) return null;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas;
    },

    preprocesarImagen: function (origenEl) {
      let w = origenEl.width || origenEl.videoWidth || 2000;
      let h = origenEl.height || origenEl.videoHeight || 2000;
      if (Math.min(w, h) < 2000) {
        const factor = 2000 / Math.min(w, h);
        w = Math.round(w * factor); h = Math.round(h * factor);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(origenEl, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data, len = data.length;

      // Escala de grises y buscar mínimo / maximo
      let min = 255, max = 0;
      for (let i = 0; i < len; i += 4) {
        const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        data[i] = data[i + 1] = data[i + 2] = g;
        if (g < min) min = g;
        if (g > max) max = g;
      }

      // Normalizar contraste (factor 1.4, punto medioi 128)
      const diff = max - min || 1;
      for (let i = 0; i < len; i += 4) {
        const g = data[i];
        const norm = ((g - min) * 255) / diff;
        let c = Math.round(128 + 1.4 * (norm - 128));
        data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(255, c));
      }

      // Filtro de Enfoque Convolutivo 3x3
      const sharp = new Uint8ClampedArray(len);
      for (let y = 0; y < h; y++) {
        const yw = y * w, yT = Math.max(0, y - 1) * w, yB = Math.min(h - 1, y + 1) * w;
        for (let x = 0; x < w; x++) {
          const idx = (yw + x) * 4;
          const val = data[idx];
          const sh = Math.max(0, Math.min(255, 5 * val - data[(yT + x) * 4] - data[(yB + x) * 4] - data[(yw + Math.max(0, x - 1)) * 4] - data[(yw + Math.min(w - 1, x + 1)) * 4]));
          sharp[idx] = sharp[idx + 1] = sharp[idx + 2] = sh;
          sharp[idx + 3] = data[idx + 3];
        }
      }

      for (let i = 0; i < len; i++) data[i] = sharp[i];
      ctx.putImageData(imgData, 0, 0);
      return canvas;
    },

    procesarOCR: function (canvasProcesado, onProgress, onComplete, onError) {
      if (typeof Tesseract === 'undefined') {
        if (onError) onError('Tesseract.js no cargado.');
        return;
      }

      Tesseract.createWorker({
        logger: function (m) {
          if (onProgress && m.status === 'recognizing text') {
            onProgress(Math.round(m.progress * 100), 'Reconociendo texto...');
          } else if (onProgress) {
            onProgress(0, 'Iniciando análisis...');
          }
        }
      })
        .then(function (w) {
          worker = w;
          return worker.loadLanguage('spa+eng')
            .then(() => worker.initialize('spa+eng'))
            .then(() => worker.setParameters({
              tessedit_pageseg_mode: '3',
              preserve_interword_spaces: '1',
              tessedit_do_invert: '1'
            }))
            .then(() => worker.recognize(canvasProcesado))
            .then(function (res) {
              const texto = global.moduloOcr.limpiarTexto(res.data.text);
              if (global.moduloStorage && texto) {
                global.moduloStorage.saveOCR(texto);
              }
              if (onComplete) onComplete(texto);
              return worker.terminate();
            });
        })
        .catch(function (err) {
          if (onError) onError('Fallo de escaneo. Revise la calidad de imagen. ' + err.message);
          if (worker) worker.terminate().catch(() => { });
        });
    },

    limpiarTexto: function (t) {
      return t ? t.replace(/\f/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim() : '';
    }
  };

})(typeof window !== 'undefined' ? window : this);
