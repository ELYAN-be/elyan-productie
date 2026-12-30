/* Reusable work-area map. Basemap: OpenFreeMap Positron (commercial use allowed, no key).
   MapLibre GL JS shows the required OpenStreetMap / OpenMapTiles attribution. */
(function (global) {
  var STYLE = 'https://tiles.openfreemap.org/styles/positron';

  function pip(lon, lat, ring) {
    var inside = false;
    var i, j;
    for (i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var yi = ring[i][1];
      var yj = ring[j][1];
      if ((yi > lat) !== (yj > lat)) {
        var xi = ring[i][0];
        var xj = ring[j][0];
        if (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
    }
    return inside;
  }

  function covers(area, lon, lat) {
    var i, h;
    for (i = 0; i < area.polys.length; i++) {
      var poly = area.polys[i];
      if (!poly[0] || !pip(lon, lat, poly[0])) continue;
      var hole = false;
      for (h = 1; h < poly.length; h++) {
        if (pip(lon, lat, poly[h])) { hole = true; break; }
      }
      if (!hole) return true;
    }
    return false;
  }

  function inRanges(zip, ranges) {
    var i;
    for (i = 0; i < ranges.length; i++) {
      if (zip >= ranges[i][0] && zip <= ranges[i][1]) return true;
    }
    return false;
  }

  function serviceCollection(postcodes, ranges) {
    var geo = global.ELYAN_AREA_GEO;
    var rows = geo && geo.areas ? geo.areas : [];
    var areas = rows.map(function (row) {
      var polys = row[1] || [];
      var minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
      polys.forEach(function (poly) {
        (poly[0] || []).forEach(function (p) {
          if (p[0] < minLon) minLon = p[0];
          if (p[0] > maxLon) maxLon = p[0];
          if (p[1] < minLat) minLat = p[1];
          if (p[1] > maxLat) maxLat = p[1];
        });
      });
      return { name: row[0], polys: polys, minLon: minLon, maxLon: maxLon, minLat: minLat, maxLat: maxLat };
    });
    var chosen = [];
    var seen = {};
    var i, a;
    for (i = 0; i < postcodes.length; i++) {
      var pc = postcodes[i];
      if (!inRanges(pc.zip, ranges)) continue;
      for (a = 0; a < areas.length; a++) {
        var box = areas[a];
        if (seen[box.name]) continue;
        if (pc.lng < box.minLon || pc.lng > box.maxLon || pc.lat < box.minLat || pc.lat > box.maxLat) continue;
        if (covers(box, pc.lng, pc.lat)) {
          seen[box.name] = true;
          chosen.push(box);
          break;
        }
      }
    }
    var minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    var features = chosen.map(function (area) {
      if (area.minLon < minLon) minLon = area.minLon;
      if (area.maxLon > maxLon) maxLon = area.maxLon;
      if (area.minLat < minLat) minLat = area.minLat;
      if (area.maxLat > maxLat) maxLat = area.maxLat;
      return {
        type: 'Feature',
        properties: { name: area.name },
        geometry: { type: 'MultiPolygon', coordinates: area.polys }
      };
    });
    return {
      areas: chosen,
      collection: { type: 'FeatureCollection', features: features },
      bounds: features.length ? [[minLon, minLat], [maxLon, maxLat]] : null
    };
  }

  function create(host, options) {
    var idle = { resize: function () {}, mark: function () {} };
    if (!host || !global.maplibregl) {
      if (host) host.hidden = true;
      return idle;
    }
    var pack = serviceCollection(options.postcodes || [], options.ranges || []);
    if (!pack.bounds) {
      host.hidden = true;
      host.innerHTML = '';
      return idle;
    }
    host.hidden = false;
    var map = new global.maplibregl.Map({
      container: host,
      style: STYLE,
      cooperativeGestures: true,
      attributionControl: { compact: true },
      fadeDuration: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false
    });
    map.addControl(new global.maplibregl.NavigationControl({
      showCompass: false,
      visualizePitch: false
    }), 'top-right');
    var marker = null;
    var pendingZip = null;
    var ready = false;

    function lookup(zip) {
      var list = options.postcodes || [];
      var i;
      for (i = 0; i < list.length; i++) if (list[i].zip === zip) return list[i];
      return null;
    }
    function insideService(pc) {
      var i;
      for (i = 0; i < pack.areas.length; i++) if (covers(pack.areas[i], pc.lng, pc.lat)) return true;
      return false;
    }
    function applyMark() {
      if (marker) {
        marker.remove();
        marker = null;
      }
      if (!pendingZip) return;
      var pc = lookup(pendingZip);
      if (!pc || !insideService(pc)) return;
      var el = document.createElement('span');
      el.className = 'vbd-area-pinpoint';
      marker = new global.maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([pc.lng, pc.lat])
        .addTo(map);
    }
    function preferDutchLabels() {
      var style = map.getStyle();
      if (!style || !style.layers) return;
      var field = [
        'coalesce',
        ['get', 'name:nl'],
        ['get', 'name_nl'],
        ['get', 'name:latin'],
        ['get', 'name']
      ];
      style.layers.forEach(function (layer) {
        if (!layer || layer.type !== 'symbol') return;
        var layout = layer.layout || {};
        if (!layout['text-field']) return;
        try {
          map.setLayoutProperty(layer.id, 'text-field', field);
        } catch (err) { /* ignore unsupported layers */ }
      });
    }

    map.on('load', function () {
      preferDutchLabels();
      if (map.getLayer('water')) map.setPaintProperty('water', 'fill-color', '#9dcae0');
      if (map.getLayer('waterway')) {
        map.setPaintProperty('waterway', 'line-color', '#83b8d5');
        map.setPaintProperty('waterway', 'line-width', ['match',['get','class'],'river',2.2,0.8]);
      }
      if (map.getLayer('park')) map.setPaintProperty('park','fill-color','#d5e6cf');
      if (map.getLayer('label_town')) {
        map.setLayoutProperty('label_town','text-size',['interpolate',['linear'],['zoom'],7,10.5,10,12.5,13,14]);
        map.setLayoutProperty('label_town','text-padding',3);
        map.setPaintProperty('label_town','text-color','#354338');
        map.setPaintProperty('label_town','text-halo-width',1.5);
      }
      var labels = map.getStyle().layers.find(function (l) { return l.type === 'symbol' && l.layout && l.layout['text-field']; });
      var before = labels && labels.id;
      map.addSource('elyan-service', { type: 'geojson', data: pack.collection, tolerance: 0.1 });
      map.addLayer({
        id: 'elyan-service-fill',
        type: 'fill',
        source: 'elyan-service',
        paint: { 'fill-color': '#3F4A32', 'fill-opacity': 0.14, 'fill-outline-color': 'transparent' }
      }, before);
      map.addLayer({
        id: 'elyan-service-line',
        type: 'line',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        source: 'elyan-service',
        paint: {
          'line-color': '#4f5c38',
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.72, 10, 1.15, 14, 2],
          'line-opacity': 0.88
        }
      }, before);
      map.fitBounds(pack.bounds, { padding: 28, maxZoom: 11.4, duration: 0 });
      ready = true;
      applyMark();
      collapseAttrib();
    });
    var userOpenedAttrib = false;
    function collapseAttrib() {
      if (userOpenedAttrib) return;
      var box = host.querySelector('.maplibregl-ctrl-attrib');
      if (box) box.classList.remove('maplibregl-compact-show');
    }
    host.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('.maplibregl-ctrl-attrib-button')) userOpenedAttrib = true;
    });
    map.on('idle', collapseAttrib);
    map.on('resize', function () { setTimeout(collapseAttrib, 40); });
    return {
      expand: function (active) {
        if (map.cooperativeGestures) {
          if (active) map.cooperativeGestures.disable();
          else map.cooperativeGestures.enable();
        }
        map.resize();
        if (ready) map.fitBounds(pack.bounds, { padding: 28, maxZoom: 11.4, duration: 0 });
      },
      resize: function () { map.resize(); },
      mark: function (zip) {
        pendingZip = zip || null;
        if (ready) applyMark();
      }
    };
  }

  global.ELYANAreaMap = { create: create };
})(window);
