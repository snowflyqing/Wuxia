import test from 'node:test';
import assert from 'node:assert/strict';
import { isPinchTouchCount, shouldPreventDoubleTapZoom } from './preventBrowserZoom';

test('detects multi-touch pinch gesture counts accurately', () => {
  assert.equal(isPinchTouchCount(0), false);
  assert.equal(isPinchTouchCount(1), false);
  assert.equal(isPinchTouchCount(2), true);
  assert.equal(isPinchTouchCount(3), true);
});

test('prevents double-tap zoom on canvas and non-interactive surfaces but keeps form controls clickable', () => {
  assert.equal(shouldPreventDoubleTapZoom('CANVAS', false), true);
  assert.equal(shouldPreventDoubleTapZoom('DIV', false), true);
  assert.equal(shouldPreventDoubleTapZoom('BUTTON', false), false);
  assert.equal(shouldPreventDoubleTapZoom('INPUT', false), false);
  assert.equal(shouldPreventDoubleTapZoom('TEXTAREA', false), false);
  assert.equal(shouldPreventDoubleTapZoom('SPAN', true), false);
});
