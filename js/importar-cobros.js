// =====================================================================
// Importar cobros (Panel siniestros)
// ---------------------------------------------------------------------
// Lee el Excel de cargos que pasa contabilidad («0.- NUEVO- CARGOS
// INCIDENCIAS TRANSPORTE.xlsx»), lo compara con los siniestros que en
// GIDT siguen en PDTE COBRO y propone cuáles marcar como COBRADO o
// ANULADO. No cambia nada hasta que el usuario confirma.
//
// · El Excel se lee en el navegador (SheetJS, que se carga solo la primera
//   vez que se usa); no se sube ni se guarda en ningún sitio.
// · Se recorren las pestañas de agencias: las que tienen en la primera
//   fila las columnas CARGO y ESTADO (EMAILS y los resúmenes por año no
//   las tienen, así que se saltan solas).
// · Cruce: Nº factura de GIDT ↔ columna CARGO (p. ej. «9H 7749»),
//   Nº albarán de GIDT ↔ columna ENTRADA (p. ej. «05-4586230» es el
//   albarán 054586230; «27-234600» es el 234600).
// · En el Excel, COBRADO / ABONADO cuentan como cobrado; ANULADO como
//   anulado. Cualquier otro estado (PTE COBRO, PROFO…) se ignora.
// · «Cuadran» = coinciden factura, albarán e importe → van marcados.
//   Si solo coincide uno de los dos números, el importe es distinto o la
//   factura está repetida, va a «A revisar» desmarcado, con el motivo.
// · El resto de pendientes se enseña solo para verificar: los que están en
//   el Excel sin cobrar («Coinciden y siguen pendientes») y los que no
//   aparecen («No están en el Excel»). Sobre estos no se cambia nada.
// =====================================================================
(function () {
  const overlay = document.getElementById('importarCobrosOverlay');
  const box = document.getElementById('importarCobrosBox');
  const btnAbrir = document.getElementById('btnImportarCobros');
  if (!overlay || !box || !btnAbrir) return;

  const ESTADOS_COBRADO = ['COBRADO', 'ABONADO', 'ABONDO'];
  const ESTADOS_ANULADO = ['ANULADO'];

  let estado = null; // { archivo, leidoEn, filasExcel, pendientes, ok, rev, anu, sel }
  let ocupado = false;

  // ---------------- Utilidades ----------------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (n) => {
    if (n === null || n === undefined || isNaN(n)) return '—';
    const [e, d] = Number(n).toFixed(2).split('.');
    return e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' €';
  };
  const fechaCorta = (iso) => {
    if (!iso) return '—';
    const [a, m, d] = String(iso).slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  };
  const usuarioActual = () => sesionActual?.nombre || sesionActual?.usuario || null;
  const pausa = () => new Promise(r => setTimeout(r, 0));

  // Valor "plano" de una celda de ExcelJS (fórmulas, texto enriquecido…).
  function valorCelda(v) {
    if (v === null || v === undefined) return null;
    if (v instanceof Date) return v;
    if (typeof v === 'object') {
      if ('result' in v) return valorCelda(v.result);
      if (Array.isArray(v.richText)) return v.richText.map(t => t.text).join('');
      if ('text' in v) return v.text;
      if ('error' in v) return null;
    }
    return v;
  }
  const texto = (v) => { const x = valorCelda(v); return x === null ? '' : String(x).trim(); };
  function numero(v) {
    const x = valorCelda(v);
    if (x === null || x === '') return null;
    if (typeof x === 'number') return x;
    const n = parseFloat(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    return isNaN(n) ? null : n;
  }

  // Todos los nº de factura/cargo que aparecen en un texto: «9H 7749»,
  // «P9-5650», «9R12975», «AH 6984», «9H396--la correcta 9R 12623»…
  // Se devuelven normalizados: serie + número sin ceros delante («9H7749»).
  function facturasEnTexto(s) {
    const out = [];
    const re = /(?:^|[^0-9A-Z])([0-9A-Z]{2})\s*-?\s*(\d{3,6})(?=\D|$)/gi;
    let m;
    const t = String(s || '').toUpperCase();
    while ((m = re.exec(t))) {
      const serie = m[1];
      if (/^\d\d$/.test(serie)) continue; // «05-…» / «27-…» son entradas, no cargos
      out.push(serie + String(parseInt(m[2], 10)));
    }
    return out;
  }
  const normFactura = (s) => facturasEnTexto(s)[0] || null;
  const textoFactura = (n) => n ? n.replace(/^([0-9A-Z]{2})(\d+)$/, '$1 $2') : '';

  // Albarán: «054586230» → «54586230». De la columna ENTRADA se sacan las
  // dos lecturas posibles: todo seguido («05-4586230» → «54586230») y lo
  // que va detrás del guion («27-234600» → «234600»).
  const sinCeros = (d) => d.replace(/^0+/, '');
  function normAlbaran(s) {
    const d = String(s ?? '').replace(/\D/g, '');
    return d.length >= 5 ? sinCeros(d) : null;
  }
  function albaranesEntrada(s) {
    const t = String(s ?? '').trim();
    const set = new Set();
    const todo = t.replace(/\D/g, '');
    if (todo.length >= 5) set.add(sinCeros(todo));
    const tras = t.split('-').slice(1).join('').replace(/\D/g, '');
    if (tras.length >= 5) set.add(sinCeros(tras));
    return [...set];
  }
  const mismoImporte = (a, b) => a !== null && b !== null && Math.abs(Number(a) - Number(b)) < 0.005;

  // ---------------- Lectura del Excel ----------------
  // Se usa SheetJS (solo para leer), que se carga la primera vez que hace
  // falta: es más tolerante que ExcelJS con Excel "reales" (imágenes,
  // formatos raros…), que a ExcelJS a veces le hacen fallar al abrirlos.
  const URL_SHEETJS = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  let cargaSheetJs = null;
  function cargarSheetJs() {
    if (window.XLSX) return Promise.resolve();
    if (!cargaSheetJs) {
      cargaSheetJs = new Promise((ok, ko) => {
        const sc = document.createElement('script');
        sc.src = URL_SHEETJS;
        sc.onload = () => ok();
        sc.onerror = () => { cargaSheetJs = null; ko(new Error('SIN_LIBRERIA')); };
        document.head.appendChild(sc);
      });
    }
    return cargaSheetJs;
  }

  async function leerExcel(archivo, progreso) {
    await cargarSheetJs();
    const wb = XLSX.read(await archivo.arrayBuffer(), { type: 'array', cellDates: true });
    const filas = [];
    const nombres = wb.SheetNames;
    for (let h = 0; h < nombres.length; h++) {
      const nombreHoja = nombres[h];
      progreso?.(h, nombres.length, nombreHoja);
      const datos = XLSX.utils.sheet_to_json(wb.Sheets[nombreHoja], { header: 1, raw: true, defval: null, blankrows: false });
      if (!datos.length) continue;
      // Cabecera: primera fila. Se toma la primera columna con cada nombre.
      const cab = {};
      (datos[0] || []).forEach((v, col) => {
        const k = texto(v).toUpperCase();
        if (k && !(k in cab)) cab[k] = col;
      });
      if (cab.CARGO === undefined || cab.ESTADO === undefined) continue;
      const celda = (r, k) => (cab[k] === undefined ? null : r[cab[k]]);
      for (let n = 1; n < datos.length; n++) {
        const r = datos[n] || [];
        const est = texto(celda(r, 'ESTADO')).toUpperCase();
        const cargo = texto(celda(r, 'CARGO'));
        const entrada = texto(celda(r, 'ENTRADA'));
        if (!cargo && !entrada) continue;
        filas.push({
          hoja: nombreHoja,
          fila: n + 1,
          tienda: texto(celda(r, 'TIENDA')),
          importe: numero(celda(r, 'IMPORTE')),
          cargoTexto: cargo,
          entradaTexto: entrada,
          facturas: facturasEnTexto(cargo),
          albaranes: albaranesEntrada(entrada),
          estado: ESTADOS_COBRADO.includes(est) ? 'COBRADO' : ESTADOS_ANULADO.includes(est) ? 'ANULADO' : null,
          estadoTexto: est
        });
      }
      await pausa();
    }
    return filas;
  }

  // ---------------- Cruce con GIDT ----------------
  function cruzar(filasExcel, pendientes) {
    // Índices del Excel (solo filas con estado útil: cobrado/anulado).
    const porFactura = new Map(), porAlbaran = new Map();
    filasExcel.forEach(f => {
      if (!f.estado) return;
      f.facturas.forEach(k => { if (!porFactura.has(k)) porFactura.set(k, []); porFactura.get(k).push(f); });
      f.albaranes.forEach(k => { if (!porAlbaran.has(k)) porAlbaran.set(k, []); porAlbaran.get(k).push(f); });
    });
    // Facturas repetidas dentro de GIDT (dos siniestros con el mismo nº).
    const facturasGidt = new Map();
    pendientes.forEach(s => { const k = normFactura(s.num_factura); if (k) facturasGidt.set(k, (facturasGidt.get(k) || 0) + 1); });
    // Facturas repetidas en el Excel (la misma en filas de distinto albarán).
    const facturaRepetidaExcel = (k) => {
      const fs = porFactura.get(k) || [];
      return new Set(fs.map(f => f.albaranes.join('|'))).size > 1;
    };

    const ok = [], rev = [], anu = [];
    pendientes.forEach(s => {
      const kF = normFactura(s.num_factura);
      const kA = normAlbaran(s.num_albaran);
      if (!kF && !kA) return;
      const porF = kF ? (porFactura.get(kF) || []) : [];
      const porA = kA ? (porAlbaran.get(kA) || []) : [];
      if (!porF.length && !porA.length) return;

      const ambos = porF.filter(f => porA.includes(f));
      const fila = ambos[0] || porA[0] || porF[0];
      const motivos = [];
      let facturaExcel = null;

      if (!ambos.length) {
        if (porA.length) {
          const fe = fila.facturas[0];
          if (fe && fe !== kF) facturaExcel = textoFactura(fe);
          motivos.push(kF
            ? `Solo coincide el albarán. En el Excel la factura es ${facturaExcel || (fila.cargoTexto || 'otra')}`
            : 'Solo coincide el albarán (el siniestro no tiene Nº factura en GIDT)');
          if (kF && porF.length && !porF.includes(fila)) {
            const otra = porF[0];
            motivos.push(`La factura ${textoFactura(kF)} está en el Excel en otro siniestro (${otra.tienda || otra.hoja})`);
          }
        } else {
          motivos.push(kA
            ? `Solo coincide la factura. En el Excel el albarán es otro (${fila.tienda || fila.hoja})`
            : 'Solo coincide la factura (el siniestro no tiene Nº albarán en GIDT)');
        }
      }
      // Factura repetida en GIDT: solo importa si el cruce se apoya únicamente
      // en la factura (si coinciden factura y albarán, la fila es de este).
      if (kF && !porA.length && facturasGidt.get(kF) > 1) motivos.push(`La factura ${textoFactura(kF)} está en más de un siniestro de GIDT`);
      if (kF && ambos.length && facturaRepetidaExcel(kF)) motivos.push(`La factura ${textoFactura(kF)} sale repetida en el Excel con otro albarán`);
      if (s.valor === null || s.valor === undefined) motivos.push('El siniestro no tiene importe en GIDT para comparar');
      else if (fila.importe !== null && !mismoImporte(s.valor, fila.importe)) motivos.push(`Importe distinto: GIDT ${eur(s.valor)} · Excel ${eur(fila.importe)}`);
      else if (fila.importe === null) motivos.push('La fila del Excel no tiene importe para comparar');

      // Se busca preferentemente una fila con el estado decidido; si en
      // el Excel hay varias filas de ese siniestro, gana la que cuadra.
      const item = {
        s, fila, motivos, facturaExcel,
        estadoNuevo: fila.estado,
        key: `${fila.estado}-${s.id}`
      };
      if (fila.estado === 'ANULADO') anu.push(item);
      else if (motivos.length) rev.push(item);
      else ok.push(item);
    });

    const orden = (a, b) => (a.s.fecha || '').localeCompare(b.s.fecha || '') || a.s.id - b.s.id;
    ok.sort(orden); rev.sort(orden); anu.sort(orden);
    const sel = {};
    ok.forEach(i => { sel[i.key] = true; });
    rev.forEach(i => { sel[i.key] = false; });
    anu.forEach(i => { sel[i.key] = !i.motivos.length; });
    const vistos = new Set([...ok, ...rev, ...anu].map(i => i.s.id));
    const { pte, noCon, noSin } = clasificarResto(filasExcel, pendientes.filter(s => !vistos.has(s.id)), facturasGidt);
    return { ok, rev, anu, sel, pte, noCon, noSin };
  }

  // Pendientes que no hay que marcar (solo informativo): se buscan en las
  // filas del Excel que no están ni cobradas ni anuladas.
  function clasificarResto(filasExcel, resto, facturasGidt) {
    const porFactura = new Map(), porAlbaran = new Map();
    const meter = (mapa, k, f) => { if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(f); };
    filasExcel.forEach(f => {
      if (f.estado) return;
      f.facturas.forEach(k => meter(porFactura, k, f));
      f.albaranes.forEach(k => meter(porAlbaran, k, f));
    });
    const pte = [], noCon = [], noSin = [];
    resto.forEach(s => {
      const kF = normFactura(s.num_factura), kA = normAlbaran(s.num_albaran);
      const candidatas = new Set([...(kF && porFactura.get(kF) || []), ...(kA && porAlbaran.get(kA) || [])]);
      if (!candidatas.size) {
        (String(s.num_factura || '').trim() ? noCon : noSin).push({ s });
        return;
      }
      // Si sale en varias filas, la que más datos tenga iguales.
      let mejor = null;
      candidatas.forEach(fila => {
        const okF = !!kF && fila.facturas.includes(kF);
        const okA = !!kA && fila.albaranes.includes(kA);
        const okI = mismoImporte(s.valor ?? null, fila.importe);
        const puntos = (okF ? 2 : 0) + (okA ? 2 : 0) + (okI ? 1 : 0);
        if (!mejor || puntos > mejor.puntos) mejor = { fila, okF, okA, okI, puntos };
      });
      const { fila, okF, okA, okI } = mejor;
      const motivos = [];
      let facturaExcel = null;
      if (!okF) {
        facturaExcel = textoFactura(fila.facturas[0]) || fila.cargoTexto || null;
        motivos.push(kF ? 'La factura del Excel es otra' : 'Falta el Nº factura en GIDT');
      }
      if (!okA) {
        motivos.push(kA ? `El albarán del Excel es otro (${fila.entradaTexto || 'vacío'})` : 'Falta el Nº albarán en GIDT');
        if (kF && facturasGidt.get(kF) > 1) motivos.push(`La factura ${textoFactura(kF)} está en más de un siniestro de GIDT`);
      }
      if (!okI) {
        motivos.push(s.valor === null || s.valor === undefined ? 'Falta el importe en GIDT'
          : fila.importe === null ? 'La fila del Excel no tiene importe'
          : 'El importe es distinto');
      }
      pte.push({ s, fila, okF, okA, okI, facturaExcel, motivos });
    });
    const orden = (a, b) => (a.s.fecha || '').localeCompare(b.s.fecha || '') || a.s.id - b.s.id;
    // Primero los que tienen alguna diferencia.
    pte.sort((a, b) => (b.motivos.length ? 1 : 0) - (a.motivos.length ? 1 : 0) || orden(a, b));
    noCon.sort(orden); noSin.sort(orden);
    return { pte, noCon, noSin };
  }

  // ---------------- Vistas ----------------
  function cabecera(sub) {
    return `<div class="ic-head">
      <div><h3 class="modal-title" style="margin:0;">📥 Importar cobros de contabilidad</h3><div class="ic-sub">${sub}</div></div>
      <button class="filtros-modal-close" data-ic-cerrar aria-label="Cerrar">✕</button>
    </div>`;
  }
  const chipArchivo = () => estado?.archivo ? `<span class="ic-file-chip">📄 ${esc(estado.archivo.name)}</span>` : '';

  function vistaSubir(error) {
    box.className = 'modal-box ic-box ic-box-subir';
    box.innerHTML = cabecera('Sube el Excel de cargos que pasa contabilidad') + `
      <label class="ic-drop" id="icDrop">
        <input type="file" id="icFile" accept=".xlsx,.xlsm" hidden>
        <div class="ic-drop-ico">📊</div>
        <b>Arrastra aquí el Excel o pulsa para elegirlo</b>
        <span>.xlsx · por ejemplo «0.- NUEVO- CARGOS INCIDENCIAS TRANSPORTE.xlsx»</span>
      </label>
      ${error ? `<p class="ic-error">${esc(error)}</p>` : ''}
      <p class="ic-nota">Se leen todas las pestañas de agencias (se ignoran EMAILS y los resúmenes por año). El Excel no se guarda en ningún sitio: se lee en el navegador y solo se usa para comparar.<br>
      Se buscan los siniestros en <b>PDTE COBRO</b> por <b>Nº factura</b> (columna CARGO) y <b>Nº albarán</b> (columna ENTRADA). Nada cambia hasta que confirmes.</p>`;
    const drop = box.querySelector('#icDrop');
    const input = box.querySelector('#icFile');
    input.addEventListener('change', () => { if (input.files[0]) procesar(input.files[0]); });
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => { const f = e.dataTransfer?.files?.[0]; if (f) procesar(f); });
  }

  const PASOS = ['Leyendo Excel', 'Extrayendo cargos de las agencias', 'Buscando siniestros pendientes de cobro', 'Comprobando importes'];
  function vistaCargando() {
    box.className = 'modal-box ic-box ic-box-subir';
    box.innerHTML = cabecera(chipArchivo()) + `
      <div class="ic-loading">
        <div class="ic-spinner"></div>
        <b id="icLdTxt">Leyendo Excel…</b>
        <div class="ic-progress"><i id="icLdBar"></i></div>
        <ul class="ic-steps" id="icLdSteps">${PASOS.map(p => `<li>${p}</li>`).join('')}</ul>
      </div>`;
  }
  function pasoCargando(i, extra) {
    const lis = box.querySelectorAll('#icLdSteps li');
    lis.forEach((li, j) => {
      li.className = j < i ? 'done' : j === i ? 'now' : '';
      li.textContent = (j < i ? '✓ ' : '') + PASOS[j] + (j === i && extra ? ` ${extra}` : (li.dataset.fin && j < i ? ` ${li.dataset.fin}` : ''));
    });
    const txt = box.querySelector('#icLdTxt');
    if (txt && PASOS[i]) txt.textContent = PASOS[i] + '…';
  }
  function finPaso(i, fin) { const li = box.querySelectorAll('#icLdSteps li')[i]; if (li) li.dataset.fin = fin; }
  function barra(p) { const b = box.querySelector('#icLdBar'); if (b) b.style.width = Math.round(p * 100) + '%'; }

  const pillTipo = (t) => {
    const cls = t === 'ROTURA' ? 'moderado' : t ? 'grave' : 'leve';
    return t ? `<span class="pill ${cls}">${esc(t)}</span>` : '';
  };
  const pillEstadoExcel = (e) => e === 'ANULADO'
    ? '<span class="ic-pill ic-pill-anu">ANULADO</span>'
    : '<span class="ic-pill ic-pill-cob">COBRADO</span>';

  function filaHtml(it, conMotivo) {
    const s = it.s, f = it.fila, on = !!estado.sel[it.key];
    const difImp = s.valor !== null && f.importe !== null && !mismoImporte(s.valor, f.importe);
    const est = f.estadoTexto === 'ABONADO' || f.estadoTexto === 'ABONDO'
      ? '<span class="ic-pill ic-pill-cob">ABONADO</span>' : pillEstadoExcel(it.estadoNuevo);
    return `<tr class="${on ? '' : 'ic-off'}">
      <td><input type="checkbox" data-ic-sel="${it.key}" ${on ? 'checked' : ''}></td>
      <td class="ic-mono">${fechaCorta(s.fecha)}</td>
      <td><b>${esc(s.agencia_nombre || '—')}</b><br><span class="ic-soft">${esc(s.tienda_nombre || '—')}</span>
        ${conMotivo && it.motivos.length ? it.motivos.map(m => `<span class="ic-motivo">⚠️ ${esc(m)}</span>`).join('') : ''}</td>
      <td class="ic-hide-m">${pillTipo(s.tipo)}</td>
      <td class="ic-mono">${esc(s.num_factura || '—')}${it.facturaExcel ? `<br><span class="ic-warn-txt">Excel: ${esc(it.facturaExcel)}</span>` : ''}</td>
      <td class="ic-mono ic-hide-m">${esc(s.num_albaran || '—')}</td>
      <td class="ic-num">${eur(s.valor)}</td>
      <td class="ic-num ${difImp ? 'ic-diff' : ''}">${eur(f.importe)}</td>
      <td>${est}</td>
      <td class="ic-hide-m"><button type="button" class="ic-ver" data-ic-ver="${s.id}" title="Abrir el siniestro">Ver</button></td>
    </tr>`;
  }

  function seccionHtml(cls, titulo, sub, lista, grupo, conMotivo) {
    if (!lista.length) return '';
    const todos = lista.every(it => estado.sel[it.key]);
    return `<div class="ic-sec ${cls}">
      <div class="ic-sec-head" data-ic-toggle>
        <input type="checkbox" data-ic-all="${grupo}" ${todos ? 'checked' : ''} title="Marcar / desmarcar todos">
        <b>${titulo}</b><span class="ic-cnt">${sub}</span><span class="ic-chev">▾</span>
      </div>
      <div class="ic-tabla-wrap"><table class="ic-tabla">
        <thead><tr><th style="width:30px"></th><th>Fecha</th><th>Agencia / tienda</th><th class="ic-hide-m">Tipo</th><th>Nº factura</th><th class="ic-hide-m">Nº albarán</th><th class="ic-num">Importe GIDT</th><th class="ic-num">Importe Excel</th><th>En Excel</th><th class="ic-hide-m"></th></tr></thead>
        <tbody>${lista.map(it => filaHtml(it, conMotivo)).join('')}</tbody>
      </table></div>
    </div>`;
  }

  function contar() {
    const marcados = [...estado.ok, ...estado.rev, ...estado.anu].filter(it => estado.sel[it.key]);
    const cob = marcados.filter(it => it.estadoNuevo === 'COBRADO');
    const anu = marcados.filter(it => it.estadoNuevo === 'ANULADO');
    return { marcados, cob, anu, totalCob: cob.reduce((t, it) => t + (Number(it.s.valor) || 0), 0) };
  }

  // ---------------- Listas de verificación (no cambian nada) ----------------
  const suma = (lista) => lista.reduce((t, it) => t + (Number(it.s.valor) || 0), 0);
  const nSin = (n) => `${n} ${n === 1 ? 'siniestro' : 'siniestros'}`;
  const diasDesde = (iso) => {
    if (!iso) return null;
    const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    const h = new Date();
    return Math.round((Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - Date.UTC(a, m - 1, d)) / 86400000);
  };
  const TIC = '<span class="ic-tic" title="Coincide con el Excel">✓</span>';

  function filaPteHtml(it) {
    const { s, fila: f } = it;
    return `<tr>
      <td class="ic-mono"><b>${s.id}</b></td>
      <td class="ic-mono">${fechaCorta(s.fecha)}</td>
      <td><b>${esc(s.agencia_nombre || '—')}</b><br><span class="ic-soft">${esc(s.tienda_nombre || '—')}</span>
        ${it.motivos.map(m => `<span class="ic-motivo">⚠️ ${esc(m)}</span>`).join('')}</td>
      <td class="ic-hide-m">${pillTipo(s.tipo)}</td>
      <td class="ic-mono">${esc(s.num_factura || '—')}${it.okF ? TIC : ''}${it.facturaExcel ? `<br><span class="ic-warn-txt">Excel: ${esc(it.facturaExcel)}</span>` : ''}</td>
      <td class="ic-mono ic-hide-m">${esc(s.num_albaran || '—')}${it.okA ? TIC : ''}</td>
      <td class="ic-num">${eur(s.valor)}</td>
      <td class="ic-num ${it.okI || s.valor === null || f.importe === null ? '' : 'ic-diff'}">${eur(f.importe)}${it.okI ? TIC : ''}</td>
      <td><span class="ic-pill ic-pill-pte">${esc(f.estadoTexto || 'Sin estado')}</span></td>
      <td class="ic-soft ic-hide-m" style="white-space:nowrap">${esc(f.hoja)} · fila ${f.fila}</td>
      <td class="ic-hide-m"><button type="button" class="ic-ver" data-ic-ver="${s.id}" title="Abrir el siniestro">Ver</button></td>
    </tr>`;
  }

  function quePasa(s) {
    if (String(s.num_factura || '').trim()) return 'Preguntar a contabilidad';
    return String(s.num_albaran || '').trim() ? 'Falta la factura en GIDT' : 'Faltan la factura y el albarán en GIDT';
  }
  function filaNoHtml({ s }) {
    const dias = diasDesde(s.fecha);
    const conFactura = !!String(s.num_factura || '').trim();
    return `<tr>
      <td class="ic-mono"><b>${s.id}</b></td>
      <td class="ic-mono">${fechaCorta(s.fecha)}</td>
      <td><b>${esc(s.agencia_nombre || '—')}</b><br><span class="ic-soft">${esc(s.tienda_nombre || '—')}</span></td>
      <td class="ic-hide-m">${pillTipo(s.tipo)}</td>
      <td class="ic-mono">${esc(s.num_factura || '—')}</td>
      <td class="ic-mono ic-hide-m">${esc(s.num_albaran || '—')}</td>
      <td class="ic-num">${eur(s.valor)}</td>
      <td class="ic-num">${dias === null ? '—' : `${dias} ${dias === 1 ? 'día' : 'días'}`}</td>
      <td class="${conFactura ? 'ic-diff' : 'ic-soft'}">${quePasa(s)}</td>
      <td class="ic-hide-m"><button type="button" class="ic-ver" data-ic-ver="${s.id}" title="Abrir el siniestro">Ver</button></td>
    </tr>`;
  }

  const CAB_PTE = '<th>Nº</th><th>Fecha</th><th>Agencia / tienda</th><th class="ic-hide-m">Tipo</th><th>Nº factura</th><th class="ic-hide-m">Nº albarán</th><th class="ic-num">Importe GIDT</th><th class="ic-num">Importe Excel</th><th>En Excel</th><th class="ic-hide-m">Dónde está</th><th class="ic-hide-m"></th>';
  const CAB_NO = '<th>Nº</th><th>Fecha</th><th>Agencia / tienda</th><th class="ic-hide-m">Tipo</th><th>Nº factura</th><th class="ic-hide-m">Nº albarán</th><th class="ic-num">Importe</th><th class="ic-num">Antigüedad</th><th>Qué pasa</th><th class="ic-hide-m"></th>';
  function seccionInfoHtml(cls, titulo, sub, cab, filas) {
    return `<div class="ic-sec ${cls}">
      <div class="ic-sec-head" data-ic-toggle><b>${titulo}</b><span class="ic-cnt">${sub}</span><span class="ic-chev">▾</span></div>
      <div class="ic-tabla-wrap"><table class="ic-tabla ic-tabla-info"><thead><tr>${cab}</tr></thead><tbody>${filas.join('')}</tbody></table></div>
    </div>`;
  }

  const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  function filtrar(lista) {
    const { q, agencia, dif } = estado.filtro;
    const busca = sinTildes(q).replace(/\s+/g, '');
    return lista.filter(it => {
      const s = it.s;
      if (agencia && s.agencia_nombre !== agencia) return false;
      if (dif && estado.vista === 'pte' && !it.motivos.length) return false;
      if (!busca) return true;
      return [s.id, s.tienda_nombre, s.num_factura, s.num_albaran, it.facturaExcel]
        .some(v => sinTildes(v).replace(/\s+/g, '').includes(busca));
    });
  }

  // Barra de buscador y filtros: solo en las listas de verificación. En la
  // de marcar no sale, para no confirmar nada que esté oculto por un filtro.
  function pintarBarra() {
    const barraEl = box.querySelector('#icBarra');
    if (!barraEl) return;
    barraEl.hidden = estado.vista === 'marcar';
    if (barraEl.hidden) return;
    const lista = estado.vista === 'pte' ? estado.pte : [...estado.noCon, ...estado.noSin];
    const agencias = [...new Set(lista.map(it => it.s.agencia_nombre).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    if (!agencias.includes(estado.filtro.agencia)) estado.filtro.agencia = '';
    barraEl.innerHTML = `
      <input type="text" data-ic-buscar placeholder="🔎 Tienda, factura, albarán o Nº" value="${esc(estado.filtro.q)}">
      <select data-ic-agencia><option value="">Todas las agencias</option>${agencias.map(a => `<option value="${esc(a)}" ${a === estado.filtro.agencia ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      ${estado.vista === 'pte' ? `<label><input type="checkbox" data-ic-dif ${estado.filtro.dif ? 'checked' : ''}> Solo con diferencias</label>` : ''}
      <span class="ic-barra-n" id="icMostrando"></span>`;
  }

  function pintarCuerpo() {
    const cuerpo = box.querySelector('#icCuerpo');
    if (!cuerpo) return;
    const { ok, rev, anu, vista } = estado;
    if (vista === 'marcar') {
      cuerpo.innerHTML =
        seccionHtml('ic-sec-warn', '⚠️ A revisar', `${nSin(rev.length)} · desmarcados: revísalos y marca los que estén bien`, rev, 'rev', true) +
        seccionHtml('ic-sec-ok', '✅ Cobrados · cuadran factura, albarán e importe', `${nSin(ok.length)} · marcados por defecto`, ok, 'ok', false) +
        seccionHtml('ic-sec-anu', '🚫 Anulados en contabilidad', `${nSin(anu.length)} · pasarán a ANULADO en GIDT`, anu, 'anu', true);
      return;
    }
    const vacio = (t) => `<div class="ic-vacio"><div style="font-size:34px;">🔍</div><b>${t}</b></div>`;
    let n = 0, total = 0, html = '';
    if (vista === 'pte') {
      const l = filtrar(estado.pte);
      n = l.length; total = estado.pte.length;
      if (n) html = seccionInfoHtml('ic-sec-pte', '🕓 Coinciden con el Excel · contabilidad aún no los ha cobrado', `${nSin(n)} · ${eur(suma(l))} · solo informativo, no se cambia nada`, CAB_PTE, l.map(filaPteHtml));
    } else {
      const con = filtrar(estado.noCon), sin = filtrar(estado.noSin);
      n = con.length + sin.length; total = estado.noCon.length + estado.noSin.length;
      if (con.length) html += seccionInfoHtml('ic-sec-no', '❗ Con factura, pero no aparecen en el Excel', `${nSin(con.length)} · ${eur(suma(con))}`, CAB_NO, con.map(filaNoHtml));
      if (sin.length) html += seccionInfoHtml('', '📄 Sin factura todavía', `${nSin(sin.length)} · normal que no estén aún`, CAB_NO, sin.map(filaNoHtml));
    }
    cuerpo.innerHTML = html || vacio(total ? 'Ningún siniestro cumple el filtro' : 'No hay ningún siniestro en esta lista');
    const m = box.querySelector('#icMostrando');
    if (m) m.textContent = n === total ? `Mostrando ${nSin(n)}` : `Mostrando ${n} de ${nSin(total)}`;
  }

  function cambiarVista(tarjeta) {
    const vista = tarjeta === 'pte' || tarjeta === 'no' ? tarjeta : 'marcar';
    const misma = vista === estado.vista && box.querySelector('#icCuerpo').childElementCount > 0;
    estado.vista = vista;
    box.querySelectorAll('[data-ic-vista]').forEach(b => {
      const activa = b.dataset.icVista === tarjeta;
      b.classList.toggle('sel', activa);
      b.setAttribute('aria-pressed', activa ? 'true' : 'false');
    });
    if (!misma) { pintarBarra(); pintarCuerpo(); box.querySelector('#icCuerpo').scrollTop = 0; }
    if (vista === 'marcar') {
      const cls = { ok: '.ic-sec-ok', rev: '.ic-sec-warn', anu: '.ic-sec-anu' }[tarjeta];
      const cuerpo = box.querySelector('#icCuerpo'), sec = cuerpo.querySelector(cls);
      if (sec) { sec.classList.remove('cerrada'); cuerpo.scrollTop += sec.getBoundingClientRect().top - cuerpo.getBoundingClientRect().top - 12; }
    }
  }

  // Excel con el resultado de los siniestros comprobados (todos, sin filtros).
  function descargarComprobacion() {
    const fila = (resultado, it, obs) => {
      const s = it.s, f = it.fila;
      const [a, m, d] = String(s.fecha || '').slice(0, 10).split('-').map(Number);
      return [resultado, s.id, a ? new Date(a, m - 1, d, 12) : '', s.agencia_nombre || '', s.tienda_nombre || '', s.tipo || '', s.num_factura || '', s.num_albaran || '',
        s.valor === null || s.valor === undefined ? '' : Number(s.valor), f?.importe ?? '', f ? (f.estadoTexto || 'SIN ESTADO') : '', f?.hoja || '', f?.fila ?? '', obs];
    };
    const mot = (it) => it.motivos.join(' · ');
    const filas = [
      ...estado.ok.map(it => fila('Cobrado, cuadra', it, mot(it))),
      ...estado.rev.map(it => fila('A revisar', it, mot(it))),
      ...estado.anu.map(it => fila('Anulado en contabilidad', it, mot(it))),
      ...estado.pte.map(it => fila('Coincide, sigue pendiente', it, mot(it))),
      ...estado.noCon.map(it => fila('No está en el Excel', it, quePasa(it.s))),
      ...estado.noSin.map(it => fila('No está en el Excel (sin factura)', it, quePasa(it.s)))
    ];
    const cab = ['Resultado', 'Nº', 'Fecha', 'Agencia', 'Tienda', 'Tipo', 'Nº factura', 'Nº albarán', 'Importe GIDT', 'Importe Excel', 'Estado Excel', 'Pestaña Excel', 'Fila Excel', 'Observaciones'];
    try {
      const ws = XLSX.utils.aoa_to_sheet([cab, ...filas], { dateNF: 'dd/mm/yyyy' });
      for (let r = 1; r <= filas.length; r++) [8, 9].forEach(c => { const x = ws[XLSX.utils.encode_cell({ r, c })]; if (x && x.t === 'n') x.z = '#,##0.00 "€"'; });
      ws['!cols'] = [30, 6, 11, 16, 20, 18, 12, 13, 13, 13, 14, 16, 10, 60].map(wch => ({ wch }));
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: filas.length, c: cab.length - 1 } }) };
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Comprobación');
      const h = new Date(), dos = (n) => String(n).padStart(2, '0');
      XLSX.writeFile(wb, `Comprobacion cobros ${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}.xlsx`);
    } catch (err) {
      console.error('Importar cobros (descargar):', err);
      modalAlert('No se pudo descargar la comprobación.', { titulo: 'Error al descargar', danger: true });
    }
  }

  function vistaResultado() {
    box.className = 'modal-box ic-box ic-box-res';
    const { ok, rev, anu, pte, noCon, noSin, pendientes } = estado;
    const hora = estado.leidoEn.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    estado.filtro = { q: '', agencia: '', dif: false };
    estado.vista = null;
    // Cada tarjeta abre su lista. Las de marcar, sin siniestros, no se pulsan.
    const tarjeta = (id, cls, titulo, lista, fija) => `<button type="button" class="ic-kpi ${cls}" data-ic-vista="${id}" ${lista.length || fija ? '' : 'disabled'}>
        <b>${lista.length}</b><span>${titulo}</span><em>${lista.length ? eur(suma(lista)) : ''}</em></button>`;

    box.innerHTML = cabecera(`${chipArchivo()} <span class="ic-soft">· leído a las ${hora} · ${nSin(pendientes.length)} de GIDT ${pendientes.length === 1 ? 'comprobado' : 'comprobados'}</span>`) + `
      <div class="ic-kpis ic-kpis-5">
        ${tarjeta('ok', 'ok', 'Cobrados que cuadran', ok)}
        ${tarjeta('rev', 'warn', 'A revisar', rev)}
        ${tarjeta('anu', 'anu', 'Anulados en contabilidad', anu)}
        ${tarjeta('pte', 'pte', 'Coinciden y siguen pendientes', pte, true)}
        ${tarjeta('no', 'no', 'No están en el Excel', [...noCon, ...noSin], true)}
      </div>
      <div class="ic-barra" id="icBarra" hidden></div>
      <div class="ic-body" id="icCuerpo"></div>
      <div class="ic-foot">
        <div class="ic-resumen" id="icResumen"></div>
        <div class="ic-foot-btns">
          <button class="btn" data-ic-descargar title="Descargar en Excel el resultado de todos los siniestros comprobados">⬇ Descargar comprobación</button>
          <button class="btn" data-ic-otro>Subir otro Excel</button>
          <button class="btn" data-ic-cerrar>Cancelar</button>
          <button class="btn primary" id="icBtnConfirmar">✔ Confirmar</button>
        </div>
      </div>`;
    cambiarVista(rev.length ? 'rev' : ok.length ? 'ok' : anu.length ? 'anu' : pte.length ? 'pte' : 'no');
    pintarResumen();
  }

  function pintarResumen() {
    const { marcados, cob, anu, totalCob } = contar();
    const r = box.querySelector('#icResumen');
    if (r) {
      r.innerHTML = marcados.length
        ? `Se marcarán <b>${cob.length}</b> como <span class="ic-pill ic-pill-cob">COBRADO</span> (${eur(totalCob)})${anu.length ? ` y <b>${anu.length}</b> como <span class="ic-pill ic-pill-anu">ANULADO</span>` : ''}`
        : `<span class="ic-soft">${estado.ok.length + estado.rev.length + estado.anu.length ? 'No hay ningún siniestro marcado.' : 'No hay cobros nuevos que marcar en este Excel.'}</span>`;
    }
    const b = box.querySelector('#icBtnConfirmar');
    // Sin nada marcado, el mismo botón pasa a ser "Cobros al día": no cambia
    // ningún siniestro, solo la fecha de la cabecera del panel.
    if (b) {
      b.disabled = false;
      b.textContent = marcados.length ? `✔ Confirmar ${marcados.length}` : '✔ Cobros al día';
      b.title = marcados.length ? '' : 'No marca ningún siniestro: solo actualiza la fecha de última actualización de cobros';
    }
  }

  // ---------------- Flujo ----------------
  async function procesar(archivo) {
    if (ocupado) return;
    if (!/\.xls[xm]$/i.test(archivo.name)) { vistaSubir('El archivo tiene que ser un Excel (.xlsx).'); return; }
    ocupado = true;
    estado = { archivo };
    vistaCargando();
    try {
      pasoCargando(0);
      barra(0.05);
      const filas = await leerExcel(archivo, (h, total, nombre) => {
        if (h === 0) { finPaso(0, `(${total} pestañas)`); pasoCargando(1); }
        barra(0.1 + 0.55 * (h / total));
        const li = box.querySelectorAll('#icLdSteps li')[1];
        if (li) li.textContent = `${PASOS[1]} · ${nombre}`;
      });
      if (!filas.length) throw new Error('SIN_HOJAS');
      finPaso(1, `(${filas.length.toLocaleString('es-ES')} filas)`);
      pasoCargando(2);
      barra(0.7);
      const { data, error } = await sb.from('panel_siniestros')
        .select('id, fecha, agencia_id, agencia_nombre, tienda_nombre, tipo, tipo_enviado, origen, informacion, recogida_limite, num_albaran, num_factura, valor, estado, correo_enviado, correo_enviado_en, reenvios, siniestro_id, incidencia_id')
        .eq('estado', 'PDTE COBRO');
      if (error) throw error;
      finPaso(2, `(${(data || []).length})`);
      pasoCargando(3);
      barra(0.9);
      await pausa();
      const res = cruzar(filas, data || []);
      Object.assign(estado, res, { filasExcel: filas, pendientes: data || [], leidoEn: new Date() });
      barra(1);
      pasoCargando(4);
      await new Promise(r => setTimeout(r, 350));
      vistaResultado();
    } catch (err) {
      console.error('Importar cobros:', err);
      vistaSubir(err?.message === 'SIN_LIBRERIA'
        ? 'No se pudo cargar el lector de Excel. Comprueba la conexión a internet y vuelve a intentarlo.'
        : err?.message === 'SIN_HOJAS'
        ? 'No se ha encontrado ninguna pestaña con las columnas CARGO y ESTADO. ¿Es el Excel de cargos de contabilidad?'
        : 'No se pudo leer el Excel. Comprueba que es el archivo correcto y vuelve a intentarlo.');
    } finally {
      ocupado = false;
    }
  }

  // Excel revisado sin nada que marcar: se deja anotado en el Registro de
  // auditoría, que es de donde sale la fecha de la cabecera del panel.
  async function marcarAlDia() {
    if (ocupado) return;
    const sinMarcar = estado.ok.length + estado.rev.length + estado.anu.length;
    if (sinMarcar) {
      const seguro = await modalConfirm(
        `Hay ${sinMarcar} ${sinMarcar === 1 ? 'siniestro encontrado' : 'siniestros encontrados'} en el Excel sin marcar: ${sinMarcar === 1 ? 'seguirá' : 'seguirán'} en PDTE COBRO.\n\nSolo se actualizará la fecha de cobros. ¿Continuar?`,
        { titulo: 'Cobros al día', icono: '📥', textoOk: 'Continuar' }
      );
      if (!seguro) return;
    }
    ocupado = true;
    const btn = box.querySelector('#icBtnConfirmar');
    if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
    try {
      // Directo y no con registrarAccion(), que no avisa si falla.
      const { error } = await sb.from('registro_acciones').insert({
        usuario: usuarioActual() || 'Sistema',
        categoria: 'siniestros',
        accion: 'Importar cobros',
        detalle: `Cobros al día, ${sinMarcar ? `${sinMarcar} ${sinMarcar === 1 ? 'siniestro encontrado' : 'siniestros encontrados'} sin marcar` : 'sin cambios en el Excel'}, desde «${estado.archivo.name}»`,
        creado_en: new Date().toISOString()
      });
      if (error) throw error;
      cerrar(true);
      if (typeof cargarUltimaImportacionCobros === 'function') cargarUltimaImportacionCobros();
      if (typeof mostrarToast === 'function') mostrarToast('Cobros al día: fecha actualizada', { posicion: 'abajo', duracionMs: 4000 });
    } catch (err) {
      console.error('Importar cobros (al día):', err);
      await modalAlert('No se pudo actualizar la fecha. Inténtalo de nuevo.', { titulo: 'Error al guardar', danger: true });
      pintarResumen();
    } finally {
      ocupado = false;
    }
  }

  async function confirmar() {
    if (ocupado) return;
    const { marcados, cob, anu } = contar();
    if (!marcados.length) { await marcarAlDia(); return; }
    // Si hay anulados, se pregunta además (como al anular a mano en el
    // detalle) si avisar a las agencias y si quitar los motivos del informe.
    let accionesAnular = null;
    if (anu.length && typeof psPreguntarAnulacion === 'function') {
      const partes = [];
      if (cob.length) partes.push(`${cob.length} como COBRADO`);
      partes.push(`${anu.length} como ANULADO`);
      accionesAnular = await psPreguntarAnulacion(anu.map(it => it.s), {
        mensaje: `Se van a marcar ${partes.join(' y ')}. Para ${anu.length === 1 ? 'el anulado' : `los ${anu.length} anulados`}, marca qué más quieres hacer:`,
        titulo: 'Confirmar cobros',
        textoOk: 'Confirmar'
      });
      if (!accionesAnular) return;
    } else {
      const ok = await modalConfirm(
        `Se van a marcar ${cob.length} ${cob.length === 1 ? 'siniestro' : 'siniestros'} como COBRADO${anu.length ? ` y ${anu.length} como ANULADO` : ''}.\n\n¿Continuar?`,
        { titulo: 'Confirmar cobros', icono: '📥', textoOk: 'Confirmar' }
      );
      if (!ok) return;
    }
    ocupado = true;
    const btn = box.querySelector('#icBtnConfirmar');
    if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
    const ahora = new Date().toISOString();
    const usuario = usuarioActual();
    const hechos = { COBRADO: [], ANULADO: [] };
    try {
      for (const [nuevo, lista] of [['COBRADO', cob], ['ANULADO', anu]]) {
        if (!lista.length) continue;
        const datos = nuevo === 'COBRADO'
          ? { estado: 'COBRADO', cobrado_en: ahora, cobrado_por: usuario, anulado_en: null, anulado_por: null, actualizado_por: usuario }
          : { estado: 'ANULADO', anulado_en: ahora, anulado_por: usuario, cobrado_en: null, cobrado_por: null, actualizado_por: usuario };
        // Solo los que siguen en PDTE COBRO: si otro usuario lo ha cambiado
        // mientras tanto, no se pisa.
        const { data, error } = await sb.from('panel_siniestros')
          .update(datos)
          .in('id', lista.map(it => it.s.id))
          .eq('estado', 'PDTE COBRO')
          .select('id');
        if (error) throw error;
        const ids = new Set((data || []).map(r => r.id));
        lista.forEach(it => { if (ids.has(it.s.id)) hechos[nuevo].push(it); });
      }

      // Avisar a las agencias / quitar motivos de los que sí se anularon.
      const erroresCorreo = [];
      if (accionesAnular && (accionesAnular.avisar || accionesAnular.quitar) && hechos.ANULADO.length && typeof psEjecutarAnulacion === 'function') {
        if (btn) btn.textContent = accionesAnular.avisar ? 'Avisando a las agencias…' : 'Quitando motivos…';
        for (const it of hechos.ANULADO) {
          Object.assign(it.s, { estado: 'ANULADO', anulado_en: ahora, anulado_por: usuario });
          const err = await psEjecutarAnulacion(it.s, accionesAnular);
          if (err) erroresCorreo.push(err);
        }
        if (typeof psRefrescarTrasAnulacion === 'function') psRefrescarTrasAnulacion();
      }

      const total = hechos.COBRADO.length + hechos.ANULADO.length;
      const saltados = marcados.length - total;
      if (typeof registrarAccion === 'function' && total) {
        const cambios = [...hechos.COBRADO, ...hechos.ANULADO].map(it => ({
          campo: `Nº ${it.s.id} · ${it.s.tienda_nombre || it.s.agencia_nombre || '—'}`,
          antes: 'PDTE COBRO',
          despues: it.estadoNuevo
        }));
        // Con await: la recarga del panel lee de aquí la fecha de la cabecera.
        await registrarAccion('siniestros', 'Importar cobros',
          `${hechos.COBRADO.length} marcados como COBRADO${hechos.ANULADO.length ? ` y ${hechos.ANULADO.length} como ANULADO` : ''} desde «${estado.archivo.name}»`,
          cambios);
      }
      cerrar(true);
      if (typeof cargarPanelSiniestros === 'function') cargarPanelSiniestros();
      if (erroresCorreo.length) {
        await modalAlert(`Los siniestros se han marcado, pero no se pudo mandar el correo de anulación de ${erroresCorreo.length === 1 ? 'este' : 'estos'}:\n\n${erroresCorreo.join('\n')}`, { titulo: 'Correos no enviados', icono: '⚠️', danger: true });
      }
      if (saltados > 0) {
        await modalAlert(`Se han marcado ${total} siniestros.\n\n${saltados} no se han cambiado porque otro usuario los modificó mientras tanto (ya no estaban en PDTE COBRO).`, { titulo: 'Cobros importados', icono: '⚠️' });
      } else if (typeof mostrarToast === 'function') {
        mostrarToast(`${hechos.COBRADO.length} siniestros marcados como COBRADO${hechos.ANULADO.length ? ` y ${hechos.ANULADO.length} como ANULADO` : ''}`, { posicion: 'abajo', duracionMs: 4000 });
      }
    } catch (err) {
      console.error('Importar cobros (guardar):', err);
      await modalAlert('No se pudieron guardar los cambios. Inténtalo de nuevo.', { titulo: 'Error al guardar', danger: true });
      if (typeof cargarPanelSiniestros === 'function') cargarPanelSiniestros();
      if (btn) pintarResumen();
    } finally {
      ocupado = false;
    }
  }

  function abrir() {
    if (typeof tienePermiso === 'function' && !tienePermiso('panel_siniestros')) return;
    estado = null;
    vistaSubir();
    overlay.classList.add('show');
  }
  async function cerrar(forzar) {
    if (ocupado && !forzar) return;
    if (!forzar && estado?.ok && contar().marcados.length) {
      const seguro = await modalConfirm('Si cierras ahora no se marcará ningún siniestro.\n\n¿Cerrar sin confirmar?', { titulo: 'Cerrar sin confirmar', textoOk: 'Cerrar', textoCancel: 'Volver' });
      if (!seguro) return;
    }
    overlay.classList.remove('show');
    estado = null;
  }

  // ---------------- Eventos ----------------
  btnAbrir.addEventListener('click', abrir);

  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-ic-cerrar]')) { cerrar(); return; }
    if (e.target.closest('[data-ic-otro]')) { estado = null; vistaSubir(); return; }
    if (e.target.closest('#icBtnConfirmar')) { confirmar(); return; }
    if (e.target.closest('[data-ic-descargar]')) { descargarComprobacion(); return; }
    const tarjeta = e.target.closest('[data-ic-vista]');
    if (tarjeta) { if (!ocupado) cambiarVista(tarjeta.dataset.icVista); return; }
    const ver = e.target.closest('[data-ic-ver]');
    if (ver) { if (typeof abrirModalPanelSiniestro === 'function') abrirModalPanelSiniestro(Number(ver.dataset.icVer)); return; }
    const head = e.target.closest('[data-ic-toggle]');
    if (head && !e.target.closest('input')) head.parentNode.classList.toggle('cerrada');
  });

  box.addEventListener('input', (e) => {
    if (e.target.matches('[data-ic-buscar]')) { estado.filtro.q = e.target.value; pintarCuerpo(); }
  });

  box.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-ic-agencia]')) { estado.filtro.agencia = t.value; pintarCuerpo(); return; }
    if (t.matches('[data-ic-dif]')) { estado.filtro.dif = t.checked; pintarCuerpo(); return; }
    if (t.matches('[data-ic-sel]')) {
      estado.sel[t.dataset.icSel] = t.checked;
      t.closest('tr')?.classList.toggle('ic-off', !t.checked);
      const sec = t.closest('.ic-sec');
      const all = sec?.querySelector('[data-ic-all]');
      if (all) all.checked = [...sec.querySelectorAll('[data-ic-sel]')].every(c => c.checked);
      pintarResumen();
    } else if (t.matches('[data-ic-all]')) {
      const lista = estado[t.dataset.icAll] || [];
      lista.forEach(it => { estado.sel[it.key] = t.checked; });
      t.closest('.ic-sec')?.querySelectorAll('[data-ic-sel]').forEach(c => { c.checked = t.checked; c.closest('tr')?.classList.toggle('ic-off', !t.checked); });
      pintarResumen();
    }
  });

  // Pinchar fuera de la ventana no hace nada: solo se cierra con ✕, Cancelar o Esc.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('show') && !document.getElementById('psModalOverlay')?.classList.contains('show') && !document.getElementById('modalOverlay')?.classList.contains('show')) cerrar();
  });
})();
