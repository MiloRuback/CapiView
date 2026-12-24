'use strict';

const CAPTURE_KEYWORDS = [
  'capture',
  'hdmi',
  'usb3',
  'usb video',
  'cam link',
  'elgato',
  'avermedia',
  'ezcap',
  'switch',
  'ms2109',
  'ms2130',
  'digital audio',
  'game capture',
  'uvc',
  'shadowcast'
];

const BUILTIN_MIC_PENALTY_KEYWORDS = [
  'microphone array',
  'microfone',
  'realtek',
  'internal mic',
  'headset',
  'communications',
  'webcam'
];

function tokenizeLabel(label = '') {
  return String(label)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !['usb', 'device', 'dispositivo', 'audio', 'video', 'interface', 'line'].includes(token));
}

function isLikelyCaptureDevice(label = '') {
  const lower = String(label).toLowerCase();
  return CAPTURE_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Picks the best matching audio input device for a selected video capture device.
 * Returns empty string if no reasonable device exists.
 */
function findBestMatchingAudioDevice(videoDevice, audioDevices = []) {
  const validAudio = (audioDevices || []).filter(
    (d) => d && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'
  );
  if (!videoDevice || validAudio.length === 0) {
    return audioDevices?.[0]?.deviceId || '';
  }

  // 1. Exact USB composite groupId match
  if (videoDevice.groupId) {
    const groupMatch = validAudio.find((a) => a.groupId && a.groupId === videoDevice.groupId);
    if (groupMatch) return groupMatch.deviceId;
  }

  const videoTokens = tokenizeLabel(videoDevice.label);
  const videoIsCapture = isLikelyCaptureDevice(videoDevice.label);

  let bestScore = -Infinity;
  let bestId = '';

  for (const audio of validAudio) {
    const labelLower = String(audio.label || '').toLowerCase();
    let score = 0;

    for (const token of videoTokens) {
      if (labelLower.includes(token)) score += 30;
    }

    if (videoIsCapture && isLikelyCaptureDevice(labelLower)) {
      score += 20;
    }
    if (labelLower.includes('digital audio') || labelLower.includes('hdmi')) {
      score += 18;
    }
    if (BUILTIN_MIC_PENALTY_KEYWORDS.some((bad) => labelLower.includes(bad))) {
      score -= 25;
    }

    if (score > bestScore) {
      bestScore = score;
      bestId = audio.deviceId;
    }
  }

  if (bestScore > 0 && bestId) return bestId;

  // Fallback: avoid built-in mic array if a non-default USB/line device exists
  const nonMic = validAudio.find(
    (a) => !BUILTIN_MIC_PENALTY_KEYWORDS.some((bad) => String(a.label || '').toLowerCase().includes(bad))
  );
  return nonMic ? nonMic.deviceId : validAudio[0].deviceId;
}

module.exports = {
  findBestMatchingAudioDevice,
  isLikelyCaptureDevice,
  tokenizeLabel
};
