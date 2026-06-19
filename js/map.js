/**
 * scanjrs — Modulo de Mapa (Leaflet.js)
 * Encapsulado en IIFE, optimizado y con menos líneas de código.
 */
(function (global) {
  'use strict';

  let mapa = null;
  let marcador = null;

  global.moduloMapa = {
    initMap: function (contenedorId, lat, lng) {
      if (mapa || typeof L === 'undefined') return;

      try {
        mapa = L.map(contenedorId).setView([lat, lng], 16);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap'
        }).addTo(mapa);

        const icono = L.divIcon({
          className: 'marcador-personalizado',
          html: '<div class="marcador-nucleo"></div><div class="marcador-pulso"></div>',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          popupAnchor: [0, -12]
        });

        marcador = L.marker([lat, lng], { icon: icono }).addTo(mapa);
        this.actualizarPopup(lat, lng);

        this.invalidarTamano();
      } catch (e) {
        console.error('Error initMap:', e);
      }
    },

    updateMap: function (contenedorId, lat, lng) {
      if (!mapa) {
        this.initMap(contenedorId, lat, lng);
        return;
      }
      mapa.setView([lat, lng], 16);
      if (marcador) {
        marcador.setLatLng([lat, lng]);
        this.actualizarPopup(lat, lng);
      }
      this.invalidarTamano();
    },

    actualizarPopup: function (lat, lng) {
      if (marcador) {
        const contenido = `
          <div class="popup-mapa" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #e8eaf0;">
            <strong style="color: #f5c518; font-family: 'Bebas Neue', sans-serif; font-size: 14px;">COORDENADAS</strong><br>
            LAT: ${Number(lat).toFixed(6)}<br>
            LNG: ${Number(lng).toFixed(6)}
          </div>
        `;
        marcador.bindPopup(contenido).openPopup();
      }
    },

    invalidarTamano: function () {
      if (mapa) {
        setTimeout(function () {
          mapa.invalidateSize();
        }, 150);
      }
    }
  };

})(typeof window !== 'undefined' ? window : this);
