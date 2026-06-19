/**
 * scanjrs — Módulo de Geolocalización
 * Encapsulado en IIFE, optimizado y con menos líneas de código.
 */
(function (global) {
  'use strict';

  global.moduloGeolocalizacion = {
    obtenerUbicacion: function (onSuccess, onError) {
      if (!navigator.geolocation) {
        if (onError) onError('La geolocalización no está soportada en este dispositivo.');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          const lat = pos.coords.latitude, lng = pos.coords.longitude, acc = pos.coords.accuracy;
          if (global.moduloStorage) {
            global.moduloStorage.saveLocation(lat, lng, acc);
          }
          if (onSuccess) {
            onSuccess({
              lat: Number(lat.toFixed(6)),
              lng: Number(lng.toFixed(6)),
              accuracy: Number(acc.toFixed(2)),
              hora: new Date(pos.timestamp).toLocaleTimeString()
            });
          }
        },
        function (err) {
          let msg = 'Error de geolocalización desconocido.';
          if (err.code === err.PERMISSION_DENIED) msg = 'Permiso denegado: active el acceso GPS.';
          else if (err.code === err.POSITION_UNAVAILABLE) msg = 'GPS sin señal: señal de satélite inactiva.';
          else if (err.code === err.TIMEOUT) msg = 'Tiempo de espera agotado (12s límite).';
          if (onError) onError(msg);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    }
  };

})(typeof window !== 'undefined' ? window : this);
