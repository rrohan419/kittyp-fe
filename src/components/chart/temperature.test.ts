import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  convertTemperature,
  formatTemperature,
  isValidTemperature,
  temperatureFromVitals,
  temperatureToCelsius,
} from './temperature.ts';

describe('prescription temperature', () => {
  it('converts an entered Fahrenheit temperature to Celsius and displays the saved unit', () => {
    const celsius = temperatureToCelsius('101.3', 'F');
    assert.equal(celsius, 38.5);
    assert.deepEqual(temperatureFromVitals({ temperatureC: celsius, temperatureUnit: 'F' }), {
      temperatureValue: '101.3',
      temperatureUnit: 'F',
    });
    assert.equal(formatTemperature({ temperatureC: celsius, temperatureUnit: 'F' }), '101.3 °F');
  });

  it('defaults legacy records to Celsius and supports switching units', () => {
    assert.equal(formatTemperature({ temperatureC: 38.5 }), '38.5 °C');
    assert.equal(formatTemperature({ temperatureC: 0 }), '0 °C');
    assert.equal(formatTemperature({ weightKg: 4 }), null);
    assert.equal(convertTemperature('38.5', 'C', 'F'), '101.3');
    assert.equal(convertTemperature('101.3', 'F', 'C'), '38.5');
    assert.equal(convertTemperature('', 'C', 'F'), '');
  });

  it('allows an empty temperature but rejects invalid entries', () => {
    assert.equal(isValidTemperature('', 'C'), true);
    assert.equal(isValidTemperature('38.5', 'C'), true);
    assert.equal(isValidTemperature('101.3', 'F'), true);
    assert.equal(isValidTemperature('not a number', 'F'), false);
    assert.equal(isValidTemperature('Infinity', 'C'), false);
    assert.equal(isValidTemperature('0x20', 'C'), false);
  });
});
