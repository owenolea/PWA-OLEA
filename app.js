/**
 * scanjrs — Orquestador Principal (app.js)
 * Encapsulado, optimizado y simplificado. Con historial restaurado.
 */
(function (global) {
  'use strict';

  let deferredPrompt = null;

  // Selector abreviado
  const $ = id => document.getElementById(id);

  // NOTIFICACIONES TOAST
  function mostrarToast(mensaje, tipo = 'success') {
    const contenedor = $('contenedor-notificaciones');
    if (!contenedor) return;

    const notificacion = document.createElement('div');
    notificacion.className = `notificacion ${tipo}`;
    const icono = tipo === 'error' ? 'fa-triangle-exclamation' : (tipo === 'info' ? 'fa-circle-info' : 'fa-circle-check');

    notificacion.innerHTML = `<i class="fa-solid ${icono}"></i><div>${mensaje}</div>`;
    contenedor.appendChild(notificacion);
    setTimeout(() => notificacion.remove(), 3000);
  }

  //  ALERTAS 
  function mostrarAlerta(panel, mensaje) {
    const el = $(`alerta-${panel}`);
    if (el) {
      el.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${mensaje}`;
      el.style.display = 'block';
    }
  }

  function ocultarAlertas() {
    ['ocr', 'geo'].forEach(p => {
      const el = $(`alerta-${p}`);
      if (el) el.style.display = 'none';
    });
  }

  const escaparHTML = text => text ? text.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])) : '';

  // --- HISTORIAL ---
  function renderHistory() {
    if (!global.moduloStorage) return;

    // Historial OCR
    const ocrList = $('lista-historial-ocr');
    if (ocrList) {
      const ocrHist = global.moduloStorage.getOCRHistory();
      ocrList.innerHTML = ocrHist.length ? ocrHist.map(item => `
        <div class="registro-item">
          <div class="registro-cabecera">
            <span><i class="fa-solid fa-expand"></i> SCAN OCR</span>
            <span>${new Date(item.date).toLocaleString()}</span>
          </div>
          <div class="registro-cuerpo texto-mono">${escaparHTML(item.text)}</div>
        </div>
      `).join('') : '<div class="historial-vacio">HISTORIAL OCR VACÍO</div>';
    }

    // Historial Geo
    const geoList = $('lista-historial-geo');
    if (geoList) {
      const geoHist = global.moduloStorage.getGeoHistory();
      geoList.innerHTML = geoHist.length ? geoHist.map(item => `
        <div class="registro-item">
          <div class="registro-cabecera">
            <span><i class="fa-solid fa-location-dot"></i> COORDENADAS</span>
            <span>${new Date(item.date).toLocaleString()}</span>
          </div>
          <div class="registro-cuerpo">
            <div class="registro-geo-detalles">
              <span class="texto-mono">LAT: ${item.lat.toFixed(6)} / LNG: ${item.lng.toFixed(6)} (+/-${item.accuracy}m)</span>
              <button class="btn-registro-ver-mapa" onclick="window.verEnMapa(${item.lat}, ${item.lng})">
                <i class="fa-solid fa-map-location-dot"></i> Ver Mapa
              </button>
            </div>
          </div>
        </div>
      `).join('') : '<div class="historial-vacio">HISTORIAL GPS VACÍO</div>';
    }
  }

  global.verEnMapa = function (lat, lng) {
    if (global.moduloMapa) {
      global.moduloMapa.updateMap('mapa-contenedor', lat, lng);
      mostrarToast(`Mapa centrado en Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`, 'info');
      $('mapa-contenedor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // --- BADGES ---
  function setBadgeState(el, state) {
    if (!el) return;
    el.className = `chapa-estado estado-${state.toLowerCase()}`;
    el.innerText = state;
  }

  // --- RED ---
  function updateNetworkState() {
    const indicator = $('indicador-red');
    if (!indicator) return;
    const online = navigator.onLine;
    indicator.className = `indicador-red ${online ? 'online' : 'offline'}`;
    indicator.innerHTML = `<i class="fa-solid fa-circle"></i> <span>${online ? 'ONLINE' : 'OFFLINE'}</span>`;
    mostrarToast(online ? 'Conexión de red establecida.' : 'Sin conexión de red activa.', online ? 'success' : 'error');
  }

  // --- INICIALIZACIÓN ---
  function init() {
    window.addEventListener('online', updateNetworkState);
    window.addEventListener('offline', updateNetworkState);
    updateNetworkState();
    renderHistory();

    // Manejo de pestañas del historial
    const tabOcr = $('tab-ocr'), tabGeo = $('tab-geo');
    if (tabOcr && tabGeo) {
      tabOcr.onclick = () => {
        tabOcr.classList.add('activa');
        tabGeo.classList.remove('activa');
        $('lista-historial-ocr').style.display = 'flex';
        $('lista-historial-geo').style.display = 'none';
      };
      tabGeo.onclick = () => {
        tabGeo.classList.add('activa');
        tabOcr.classList.remove('activa');
        $('lista-historial-geo').style.display = 'flex';
        $('lista-historial-ocr').style.display = 'none';
      };
    }

    // Comprobar si ya está instalada la PWA para ocultar el botón
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      const btn = $('btn-instalar');
      if (btn) btn.style.display = 'none';
    }

    // Instalación PWA
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredPrompt = e;
      const btn = $('btn-instalar');
      if (btn) btn.style.display = 'inline-flex';
    });

    $('btn-instalar')?.addEventListener('click', () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(choice => {
          if (choice.outcome === 'accepted') mostrarToast('scanjrs instalada con éxito.', 'success');
          $('btn-instalar').style.display = 'none';
          deferredPrompt = null;
        });
      } else {
        mostrarToast('Para instalar, acceda desde localhost o HTTPS y use un navegador compatible.', 'info');
      }
    });

    window.addEventListener('appinstalled', () => {
      mostrarToast('scanjrs agregada a la pantalla de inicio.', 'success');
      if ($('btn-instalar')) $('btn-instalar').style.display = 'none';
    });

    // Limpiar Historial
    $('btn-limpiar-historial')?.addEventListener('click', () => {
      if (confirm('¿Desea vaciar de forma permanente todo el historial?')) {
        global.moduloStorage?.clearAll();
        renderHistory();
        mostrarToast('Historial completo eliminado.', 'info');
      }
    });

    // GPS: Capturar posición
    $('btn-obtener-gps')?.addEventListener('click', () => {
      ocultarAlertas();
      setBadgeState($('estado-geo'), 'PROCESANDO');
      if (global.moduloGeolocalizacion) {
        global.moduloGeolocalizacion.obtenerUbicacion(
          coords => {
            $('geo-lat').innerText = coords.lat.toFixed(6);
            $('geo-lng').innerText = coords.lng.toFixed(6);
            $('geo-precision').innerText = coords.accuracy + ' m';
            $('geo-hora').innerText = coords.hora;
            setBadgeState($('estado-geo'), 'COMPLETADO');
            mostrarToast('Ubicación GPS capturada.', 'success');
            global.moduloMapa?.updateMap('mapa-contenedor', coords.lat, coords.lng);
            
            // Guardar ubicación y refrescar historial
            global.moduloStorage?.saveLocation(coords.lat, coords.lng, coords.accuracy);
            renderHistory();
          },
          err => {
            setBadgeState($('estado-geo'), 'ERROR');
            mostrarAlerta('geo', err);
            mostrarToast('Error al capturar ubicación.', 'error');
          }
        );
      }
    });

    // OCR: Activar Cámara
    $('btn-activar-camara')?.addEventListener('click', () => {
      ocultarAlertas();
      setBadgeState($('estado-ocr'), 'PROCESANDO');
      global.moduloOcr?.iniciarCamara(
        $('video-stream'),
        $('modal-camara'),
        () => {
          setBadgeState($('estado-ocr'), 'COMPLETADO');
          mostrarToast('Cámara iniciada correctamente.', 'info');
        },
        err => {
          setBadgeState($('estado-ocr'), 'ERROR');
          mostrarAlerta('ocr', err);
          mostrarToast('Error al activar la cámara.', 'error');
        }
      );
    });

    // OCR: Cerrar Cámara
    $('btn-cerrar-camara')?.addEventListener('click', () => {
      global.moduloOcr?.detenerCamara();
      setBadgeState($('estado-ocr'), 'INACTIVO');
    });

    // OCR: Capturar Fotograma
    $('btn-capturar')?.addEventListener('click', () => {
      const frame = global.moduloOcr?.capturarFotograma();
      global.moduloOcr?.detenerCamara();
      if (frame) {
        $('resultado-ocr-contenedor').style.display = 'none';
        $('progreso-contenedor').style.display = 'none';
        $('previsualizacion-contenedor').style.display = 'flex';
        const canvas = $('canvas-previa');
        if (canvas) {
          canvas.width = frame.width;
          canvas.height = frame.height;
          canvas.getContext('2d').drawImage(frame, 0, 0);
        }
        setBadgeState($('estado-ocr'), 'COMPLETADO');
        mostrarToast('Fotograma capturado con éxito.', 'success');
      } else {
        setBadgeState($('estado-ocr'), 'ERROR');
        mostrarAlerta('ocr', 'Error: No se pudo capturar el fotograma.');
      }
    });

    // OCR: Cargar Imagen
    $('input-archivo')?.addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      ocultarAlertas();
      setBadgeState($('estado-ocr'), 'PROCESANDO');
      global.moduloOcr?.detenerCamara();

      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          $('resultado-ocr-contenedor').style.display = 'none';
          $('progreso-contenedor').style.display = 'none';
          $('previsualizacion-contenedor').style.display = 'flex';
          const canvas = $('canvas-previa');
          if (canvas) {
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.getContext('2d').drawImage(img, 0, 0);
          }
          setBadgeState($('estado-ocr'), 'COMPLETADO');
          mostrarToast('Imagen cargada.', 'success');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    // OCR: Procesar Imagen
    $('btn-procesar-ocr')?.addEventListener('click', () => {
      const canvas = $('canvas-previa');
      if (!canvas) return;

      $('previsualizacion-contenedor').style.display = 'none';
      const progressSect = $('progreso-contenedor');
      if (progressSect) {
        progressSect.style.display = 'flex';
        $('progreso-barra-relleno').style.width = '0%';
        $('progreso-porcentaje').innerText = '0%';
        $('progreso-texto').innerText = 'Preprocesando imagen...';
      }
      setBadgeState($('estado-ocr'), 'PROCESANDO');

      setTimeout(() => {
        try {
          const preprocessed = global.moduloOcr.preprocesarImagen(canvas);
          global.moduloOcr.procesarOCR(
            preprocessed,
            (pct, status) => {
              $('progreso-barra-relleno').style.width = pct + '%';
              $('progreso-porcentaje').innerText = pct + '%';
              $('progreso-texto').innerText = status;
            },
            text => {
              progressSect.style.display = 'none';
              $('resultado-ocr-contenedor').style.display = 'flex';
              $('resultado-texto').value = text;
              setBadgeState($('estado-ocr'), 'COMPLETADO');
              mostrarToast('Texto extraído con éxito.', 'success');
              
              // Guardar en historial y refrescar
              global.moduloStorage?.saveOCR(text);
              renderHistory();
            },
            err => {
              progressSect.style.display = 'none';
              setBadgeState($('estado-ocr'), 'ERROR');
              mostrarAlerta('ocr', err);
              mostrarToast('Error al analizar caracteres.', 'error');
            }
          );
        } catch (err) {
          progressSect.style.display = 'none';
          setBadgeState($('estado-ocr'), 'ERROR');
          mostrarAlerta('ocr', 'Fallo al preprocesar la imagen.');
          mostrarToast('Error de procesamiento.', 'error');
        }
      }, 50);
    });

    // OCR: Copiar Resultado
    $('btn-copiar')?.addEventListener('click', () => {
      const txt = $('resultado-texto').value;
      if (txt) {
        navigator.clipboard.writeText(txt)
          .then(() => mostrarToast('Texto copiado al portapapeles.', 'success'))
          .catch(() => mostrarToast('No se pudo copiar el texto.', 'error'));
      }
    });

    // OCR: Descargar Archivo TXT
    $('btn-descargar')?.addEventListener('click', () => {
      const txt = $('resultado-texto').value;
      if (txt) {
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `scanjrs_ocr_${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        mostrarToast('Archivo de texto .TXT descargado.', 'success');
      }
    });

    // OCR: Limpiar Resultado
    $('btn-limpiar')?.addEventListener('click', () => {
      $('resultado-texto').value = '';
      $('resultado-ocr-contenedor').style.display = 'none';
      setBadgeState($('estado-ocr'), 'INACTIVO');
    });

    // Registrar Service Worker (ignorar en protocolo file://)
    if (window.location.protocol !== 'file:' && 'serviceWorker' in navigator) {
      const registerSW = () => {
        navigator.serviceWorker.register('./service-worker.js')
          .then(reg => console.log('SW registrado con éxito. Scope:', reg.scope))
          .catch(err => console.error('Error al registrar SW:', err));
      };
      if (document.readyState === 'complete') registerSW();
      else window.addEventListener('load', registerSW);
    }
  }

  document.addEventListener('DOMContentLoaded', init);

})(typeof window !== 'undefined' ? window : this);
