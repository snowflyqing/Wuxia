import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPinchOrScaleGesture,
  isPinchTouchCount,
  shouldPreventDoubleTapZoom,
  shouldPreventTouchEndDefault,
} from './preventBrowserZoom';

test('detects multi-touch pinch gesture counts accurately', () => {
  assert.equal(isPinchTouchCount(0), false);
  assert.equal(isPinchTouchCount(1), false);
  assert.equal(isPinchTouchCount(2), true);
  assert.equal(isPinchTouchCount(3), true);
});

test('detects WebKit TouchEvent.scale pinch gestures even with single reported touch', () => {
  assert.equal(isPinchOrScaleGesture(1, 1), false);
  assert.equal(isPinchOrScaleGesture(1, undefined), false);
  assert.equal(isPinchOrScaleGesture(1, 1.08), true);
  assert.equal(isPinchOrScaleGesture(1, 0.92), true);
  assert.equal(isPinchOrScaleGesture(2, 1), true);
});

test('prevents double-tap zoom on canvas and gameplay controls while exempting editable inputs and scroll panels', () => {
  assert.equal(shouldPreventDoubleTapZoom('CANVAS', false), true);
  assert.equal(shouldPreventDoubleTapZoom('DIV', false), true);
  assert.equal(shouldPreventDoubleTapZoom('BUTTON', false), true);
  assert.equal(shouldPreventDoubleTapZoom('INPUT', false), false);
  assert.equal(shouldPreventDoubleTapZoom('TEXTAREA', false), false);
  assert.equal(shouldPreventDoubleTapZoom('SELECT', false), false);
  assert.equal(shouldPreventDoubleTapZoom('SPAN', true), false);
});

test('always blocks touchend default on canvas and mobile combat pads even with slow or multi-finger taps', () => {
  assert.equal(
    shouldPreventTouchEndDefault({
      tagName: 'BUTTON',
      isActionControl: true,
      isCanvas: false,
      isInsideEditableOrScroll: false,
      isRegularButton: false,
      dtMs: 1200,
    }),
    true
  );
  assert.equal(
    shouldPreventTouchEndDefault({
      tagName: 'CANVAS',
      isActionControl: false,
      isCanvas: true,
      isInsideEditableOrScroll: false,
      isRegularButton: false,
      dtMs: 900,
    }),
    true
  );
  // Regular HUD/menu buttons stay clickable
  assert.equal(
    shouldPreventTouchEndDefault({
      tagName: 'BUTTON',
      isActionControl: false,
      isCanvas: false,
      isInsideEditableOrScroll: false,
      isRegularButton: true,
      dtMs: 150,
    }),
    false
  );
  // Rapid double-tap on non-button, non-editable background is blocked
  assert.equal(
    shouldPreventTouchEndDefault({
      tagName: 'DIV',
      isActionControl: false,
      isCanvas: false,
      isInsideEditableOrScroll: false,
      isRegularButton: false,
      dtMs: 220,
    }),
    true
  );
});
