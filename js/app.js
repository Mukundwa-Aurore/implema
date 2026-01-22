;(function () {
  function byId(id) {
    return document.getElementById(id)
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key)
      if (!raw) return fallback
      var parsed = JSON.parse(raw)
      return parsed == null ? fallback : parsed
    } catch (err) {
      console.error('Failed to read from storage', key, err)
      return fallback
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (err) {
      console.error('Failed to write to storage', key, err)
    }
  }

  function upsertUnit(unit) {
    var units = readJson('fems_units', [])
    var idx = -1
    for (var i = 0; i < units.length; i++) {
      if (units[i].extinguisherId === unit.extinguisherId) {
        idx = i
        break
      }
    }
    if (idx === -1) {
      units.push(unit)
    } else {
      units[idx] = unit
    }
    writeJson('fems_units', units)
  }

  function findUnitById(id) {
    var units = readJson('fems_units', [])
    for (var i = 0; i < units.length; i++) {
      if (String(units[i].extinguisherId).toUpperCase() === String(id).toUpperCase()) {
        return units[i]
      }
    }
    return null
  }

  function recordInspection(payload) {
    var inspections = readJson('fems_inspections', [])
    inspections.push(payload)
    writeJson('fems_inspections', inspections)
  }

  function buildQrUrl(data) {
    // Uses Google chart API to render a QR image from encoded data (no extra JS libraries needed)
    var json = typeof data === 'string' ? data : JSON.stringify(data)
    var encoded = encodeURIComponent(json)
    // chs = size, cht = type (qr), chl = data
    return 'https://chart.googleapis.com/chart?chs=260x260&cht=qr&choe=UTF-8&chl=' + encoded
  }

  function showQrForUnit(unit) {
    var qrWrapper = byId('qr-preview-wrapper')
    var qrImg = byId('qr-image')
    var qrMetaId = byId('qr-meta-id')
    var qrMetaLocation = byId('qr-meta-location')
    var qrMetaExpiry = byId('qr-meta-expiry')

    if (!qrWrapper || !qrImg) return

    var qrPayload = {
      extinguisherId: unit.extinguisherId,
      serialNumber: unit.serialNumber,
      type: unit.type,
      location: unit.location,
      expiryDate: unit.expiryDate,
    }

    var url = buildQrUrl(qrPayload)
    qrImg.src = url

    if (qrMetaId) qrMetaId.textContent = unit.extinguisherId
    if (qrMetaLocation) qrMetaLocation.textContent = unit.location || '—'
    if (qrMetaExpiry) qrMetaExpiry.textContent = unit.expiryDate || '—'

    qrWrapper.classList.remove('hidden')
  }

  function populateInspectUnit(unit) {
    var containerBefore = byId('inspect-before')
    var containerAfter = byId('inspect-after')
    if (containerBefore && containerAfter) {
      containerBefore.classList.add('hidden')
      containerAfter.classList.remove('hidden')
    }

    var idEl = byId('inspect-unit-id')
    var serialEl = byId('inspect-serial')
    var typeEl = byId('inspect-type')
    var locEl = byId('inspect-location')
    var lastEl = byId('inspect-last-date')

    if (idEl) idEl.textContent = unit.extinguisherId || unit.serialNumber || 'N/A'
    if (serialEl) serialEl.textContent = unit.serialNumber || 'N/A'
    if (typeEl) typeEl.textContent = unit.type || 'N/A'
    if (locEl) locEl.textContent = unit.location || 'N/A'
    if (lastEl) lastEl.textContent = unit.lastInspectionDate || '—'
  }

  document.addEventListener('click', function (e) {
    var target = e.target
    if (!(target instanceof HTMLElement)) return

    var scanBtn = target.closest('[data-action="simulate-scan"]')
    if (scanBtn) {
      var manualInput = byId('manualId')
      var idVal = manualInput && manualInput.value ? manualInput.value : null
      var unit = idVal ? findUnitById(idVal) : null

      if (!unit && idVal) {
        alert('No unit found with ID "' + idVal + '". Make sure it is registered first.')
        return
      }

      if (unit) {
        populateInspectUnit(unit)
      } else {
        var before = byId('inspect-before')
        var after = byId('inspect-after')
        if (before) before.classList.add('hidden')
        if (after) after.classList.remove('hidden')
      }
      return
    }

    var scanAnotherBtn = target.closest('[data-action="scan-another"]')
    if (scanAnotherBtn) {
      var before2 = byId('inspect-before')
      var after2 = byId('inspect-after')
      if (after2) after2.classList.add('hidden')
      if (before2) before2.classList.remove('hidden')
      return
    }

    var toggleAddLocation = target.closest('[data-action="toggle-add-location"]')
    if (toggleAddLocation) {
      var panel = byId('add-location-panel')
      if (panel) panel.classList.toggle('hidden')
      return
    }

    var cancelAddLocation = target.closest('[data-action="cancel-add-location"]')
    if (cancelAddLocation) {
      var panel2 = byId('add-location-panel')
      if (panel2) panel2.classList.add('hidden')
      return
    }

    var downloadQrBtn = target.closest('[data-action="download-qr"]')
    if (downloadQrBtn) {
      var img = byId('qr-image')
      if (img && img.src) {
        var a = document.createElement('a')
        a.href = img.src
        a.download = (byId('qr-meta-id') ? byId('qr-meta-id').textContent : 'extinguisher') + '-qr.png'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }
      return
    }

    var printQrBtn = target.closest('[data-action="print-qr"]')
    if (printQrBtn) {
      var img2 = byId('qr-image')
      if (img2 && img2.src) {
        var win = window.open('', '_blank')
        if (win) {
          win.document.write(
            '<!doctype html><html><head><title>Print QR</title></head><body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0">' +
              '<img src="' +
              img2.src +
              '" style="max-width:90%;height:auto" />' +
              '</body></html>'
          )
          win.document.close()
          win.focus()
          win.print()
        }
      }
      return
    }
  })

  document.addEventListener('submit', function (e) {
    var form = e.target
    if (!(form instanceof HTMLFormElement)) return

    if (!form.hasAttribute('data-prevent-default')) {
      return
    }

    var name = form.getAttribute('name') || ''
    var data = new FormData(form)
    var obj = {}
    data.forEach(function (v, k) {
      obj[k] = v
    })

    if (name === 'register-unit') {
      e.preventDefault()

      var todayIso = new Date().toISOString().slice(0, 10)
      var extinguisherId = obj.serialNumber || 'EXT-' + Date.now()

      var unit = {
        extinguisherId: extinguisherId,
        serialNumber: obj.serialNumber || extinguisherId,
        type: obj.type || '',
        capacity: obj.weight || '',
        location: obj.location || '',
        manufacturer: obj.manufacturer || '',
        purchaseDate: obj.purchaseDate || todayIso,
        expiryDate: obj.expiryDate || '',
        status: 'Active',
        lastInspectionDate: null,
      }

      upsertUnit(unit)
      showQrForUnit(unit)

      alert('Unit "' + unit.extinguisherId + '" registered successfully. A QR code has been generated.')
      form.reset()
      return
    }

    if (name === 'inspection') {
      e.preventDefault()

      var unitIdInput = byId('inspect-unit-id')
      var unitId = unitIdInput ? unitIdInput.textContent : null
      var unitForUpdate = unitId ? findUnitById(unitId) : null
      var inspectionDate = new Date().toISOString().slice(0, 10)

      var inspection = {
        inspectionId: 'INSP-' + Date.now(),
        extinguisherId: unitId || null,
        inspectionDate: inspectionDate,
        inspectorName: obj.inspectorName || '',
        condition: obj.condition || '',
        pressureLevel: obj.pressure || '',
        sealStatus: obj.seal || '',
        remarks: obj.remarks || '',
        nextInspectionDate: obj.nextInspectionDate || '',
      }

      recordInspection(inspection)

      if (unitForUpdate) {
        unitForUpdate.lastInspectionDate = inspectionDate
        if (inspection.condition === 'poor' || inspection.pressureLevel === 'fail' || inspection.sealStatus === 'fail') {
          unitForUpdate.status = 'Needs Service'
        } else {
          unitForUpdate.status = 'Active'
        }
        upsertUnit(unitForUpdate)
      }

      alert('Inspection recorded for unit ' + (unitId || '(unknown)'))
      form.reset()
      return
    }

    // Fallback: keep previous console logging behavior for other forms
    if (form.hasAttribute('data-prevent-default')) {
      e.preventDefault()
      console.log('Form submit:', name || form.id || '(unnamed)', obj)
      form.reset()
    }
  })
})()
