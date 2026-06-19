/**
 * scanjrs — Módulo de Almacenamiento Local (Storage)
 * Encapsulado en IIFE, optimizado y con menos líneas de codigo.
 */
(function (global) {
  'use strict';

  const CLAVE_OCR = 'ocr_hist_v1';
  const CLAVE_GEO = 'geo_hist_v1';
  const MAX = 50;

  function obtener(clave) {
    try {
      return JSON.parse(localStorage.getItem(clave)) || [];
    } catch (e) {
      return [];
    }
  }

  function guardar(clave, datos) {
    try {
      localStorage.setItem(clave, JSON.stringify(datos));
    } catch (e) {
      console.error('Error localStorage:', e);
    }
  }

  global.moduloStorage = {
    saveOCR: function (texto) {
      if (!texto) return obtener(CLAVE_OCR);
      const hist = obtener(CLAVE_OCR);
      hist.unshift({
        id: 'ocr_' + Date.now(),
        date: new Date().toISOString(),
        text: texto.substring(0, 200)
      });
      const act = hist.slice(0, MAX);
      guardar(CLAVE_OCR, act);
      return act;
    },

    getOCRHistory: function () {
      return obtener(CLAVE_OCR);
    },

    saveLocation: function (lat, lng, accuracy) {
      const hist = obtener(CLAVE_GEO);
      hist.unshift({
        id: 'geo_' + Date.now(),
        date: new Date().toISOString(),
        lat: Number(Number(lat).toFixed(6)),
        lng: Number(Number(lng).toFixed(6)),
        accuracy: Number(Number(accuracy).toFixed(2))
      });
      const act = hist.slice(0, MAX);
      guardar(CLAVE_GEO, act);
      return act;
    },

    getGeoHistory: function () {
      return obtener(CLAVE_GEO);
    },

    clearAll: function () {
      localStorage.removeItem(CLAVE_OCR);
      localStorage.removeItem(CLAVE_GEO);
      return true;
    }
  };

})(typeof window !== 'undefined' ? window : this);
