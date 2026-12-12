/*
 * The transistor as a switch: base current from the input, the collector current it allows,
 * where it saturates, the resistors around it, and the heat it has to lose.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Transistor = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VBE = 0.7;   // the base-emitter drop that has to be overcome before any base current flows

  function fail(message) { throw new Error(message); }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  /* Base current, the collector current the gain allows, and what the load resistor actually permits.
     When the gain asks for more than the resistor allows the transistor is saturated. */
  function switchState(inputVoltage, baseResistorOhm, gain, supplyVoltage, loadResistorOhm) {
    var vin = Number(inputVoltage);
    if (!isFinite(vin)) fail('جهد الدخل لازم يكون رقم');
    var rb = positive(baseResistorOhm, 'مقاومة القاعدة لازم تكون أكبر من صفر');
    var hfe = positive(gain, 'معامل التكبير لازم يكون أكبر من صفر');
    var vcc = positive(supplyVoltage, 'جهد التغذية لازم يكون أكبر من صفر');
    var rc = positive(loadResistorOhm, 'مقاومة الحمل لازم تكون أكبر من صفر');
    if (vin <= VBE) fail('جهد الدخل لازم يكون أكبر من 0.7 فولت، وإلا مفيش تيار قاعدة');
    var ib = (vin - VBE) / rb;
    var icAllowed = hfe * ib;
    var icMax = vcc / rc;
    var saturated = icAllowed >= icMax;
    var ic = saturated ? icMax : icAllowed;
    var vce = saturated ? 0 : vcc - ic * rc;
    return {
      baseCurrent: ib,
      collectorAllowed: icAllowed,
      collectorCurrent: ic,
      collectorMax: icMax,
      saturated: saturated,
      vce: vce,
      powerW: vce * ic,
      gain: hfe
    };
  }

  /* The base resistor that gives a wanted collector current in the active region. */
  function baseResistor(inputVoltage, gain, wantedCollectorA) {
    var vin = Number(inputVoltage);
    if (!isFinite(vin) || vin <= VBE) fail('جهد الدخل لازم يكون أكبر من 0.7 فولت، وإلا مفيش تيار قاعدة');
    var hfe = positive(gain, 'معامل التكبير لازم يكون أكبر من صفر');
    var ic = positive(wantedCollectorA, 'التيار المطلوب في المجمع لازم يكون أكبر من صفر');
    var ib = ic / hfe;
    return { baseCurrent: ib, resistanceOhm: (vin - VBE) / ib };
  }

  /* The load resistor for a wanted collector current, and the power it has to take. */
  function loadResistor(supplyVoltage, collectorA) {
    var vcc = positive(supplyVoltage, 'جهد التغذية لازم يكون أكبر من صفر');
    var ic = positive(collectorA, 'تيار المجمع لازم يكون أكبر من صفر');
    var rc = vcc / ic;
    return { resistanceOhm: rc, powerW: ic * ic * rc };
  }

  /* The series resistor an LED needs, and the power split between the resistor and the LED. */
  function ledResistor(supplyVoltage, forwardVoltage, currentMa) {
    var vcc = positive(supplyVoltage, 'جهد التغذية لازم يكون أكبر من صفر');
    var vf = Number(forwardVoltage);
    if (!isFinite(vf) || vf < 0) fail('جهد تشغيل الليد مش ممكن يكون سالب');
    if (vf >= vcc) fail('جهد تشغيل الليد لازم يكون أقل من جهد التغذية، وإلا الليد مش هينور');
    var i = positive(currentMa, 'تيار الليد لازم يكون أكبر من صفر') / 1000;
    var r = (vcc - vf) / i;
    return { resistanceOhm: r, resistorPowerW: i * i * r, ledPowerW: vf * i, currentA: i };
  }

  /* The heat in the transistor, and the junction rise it causes on a given thermal resistance. */
  function dissipation(vceV, collectorA, thermalResistance) {
    var v = Number(vceV);
    if (!isFinite(v) || v < 0) fail('جهد المجمع-الباعث مش ممكن يكون سالب');
    var ic = positive(collectorA, 'تيار المجمع لازم يكون أكبر من صفر');
    var out = { powerW: v * ic };
    if (thermalResistance !== undefined && thermalResistance !== null && thermalResistance !== '') {
      var th = positive(thermalResistance, 'المقاومة الحرارية لازم تكون أكبر من صفر');
      out.riseC = v * ic * th;
    }
    return out;
  }

  return { VBE: VBE, switchState: switchState, baseResistor: baseResistor, loadResistor: loadResistor,
    ledResistor: ledResistor, dissipation: dissipation };
});
