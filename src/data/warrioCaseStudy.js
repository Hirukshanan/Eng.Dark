import { warrioRepository, warrioRevision } from './projectMetadata';
import WarrioOcrLab from '../components/WarrioOcrLab';

const reviewRevision = '34f246094314c49276d0de01b0fd722d6de6545b';
const asset = `${import.meta.env.BASE_URL}projects/warrio/`;
const main = `${warrioRepository}/blob/${warrioRevision}`;

const workflow = [
  ['picker', 'Android Photo Picker', 230, 69, 'The wallet launches the system image picker, which returns one image URI. This build does not implement camera capture.'],
  ['orientation', 'Image loading & EXIF', 670, 69, 'ReceiptImageLoader opens the URI through ContentResolver and applies EXIF rotation or mirroring.'],
  ['sampling', 'Bitmap sampling', 670, 188, 'Decode bounds first, then sample to cap the longest edge at 1600 px for preview and 2400 px for recognition.'],
  ['recognition', 'Native ML Kit OCR', 230, 188, 'The bundled Latin-script recognizer processes the bitmap on the I/O dispatcher and returns text.', 'I integrated ML Kit and bounded image loading.'],
  ['text', 'Editable text', 230, 307, 'Recognition returns raw text for correction. Empty or failed recognition also permits manual text entry.'],
  ['parser', 'Labelled-field parser', 670, 307, 'Explicit labels produce suggestions. Conflicting values, invalid dates and unsupported warranty durations stay blank.', 'I implemented the labelled-field parser and tested ambiguous inputs.'],
  ['review', 'Product review', 670, 426, 'The registration form validates product name, brand, ISO date and a warranty duration of 1–120 whole months before confirmation.'],
  ['wallet', 'In-memory wallet', 230, 426, 'Confirmation adds one SELF_ADDED record to the Compose wallet state for the current session.']
];

function contribution(title, description, links) {
  return { title, description, links: links.map(([label, ref]) => ({ label, url: `${warrioRepository}/${ref}` })) };
}

function capture(file, title, description, alt) {
  return { title, description, image: { src: `${asset}${file}.webp`, width: 1080, height: 2424, alt } };
}

export default {
  galleryLayout: 'portrait-pair',
  heroCaption: 'Decorative Eng.Dark cover artwork.',
  gallery: [
    capture('07-ocr-text', 'Editable OCR output', 'ML Kit recognized the labelled text and inserted an extra space in the serial number.', 'Android screenshot of the synthetic receipt above editable ML Kit output showing SYN- 24001.'),
    capture('08b-reviewed-correction', 'Reviewed product details', 'The corrected serial and warranty fields are ready for confirmation.', 'Android product review form with corrected serial SYN-24001, purchase date and 12-month warranty.')
  ],
  screenshotCaption: 'Authentic Pixel 10 emulator captures with a synthetic receipt.',
  architecture: {
    title: 'OCR processing workflow',
    summary: 'Recognition reads Latin-script text. Parsing suggests labelled fields. The user reviews the suggestions before registering a session record.',
    contributionLabel: 'My OCR engineering work',
    initialNode: 'recognition',
    groups: [],
    nodes: workflow.map(([id, title, x, y, description, contribution]) => ({ id, title, label: title, x, y, description, contribution })),
    connections: [
      ['picker', 'orientation', 'Open the selected image URI', 'M353 69 H547'],
      ['orientation', 'sampling', 'Decode with image bounds and EXIF metadata', 'M670 95 V162'],
      ['sampling', 'recognition', 'Pass the bounded OCR bitmap', 'M547 188 H353'],
      ['recognition', 'text', 'Present raw text for editing', 'M230 214 V281'],
      ['text', 'parser', 'Parse the corrected text by label', 'M353 307 H547'],
      ['parser', 'review', 'Prefill validated suggestions', 'M670 333 V400'],
      ['review', 'wallet', 'Register the confirmed product for this session', 'M547 426 H353']
    ],
    note: 'Recognition and parsing are separate steps on the Android device. Registration keeps the reviewed record in memory.',
    source: `${main}/app/src/main/java/com/warrio/app/ui/WarrioApp.kt`
  },
  contributionTitle: 'My Android engineering contributions',
  contributions: [
    contribution('Receipt image input', 'Added the wallet entry point, Android Photo Picker and receipt preview.', [['Image input commit', 'commit/6f01291']]),
    contribution('Native OCR and text review', 'Integrated bundled ML Kit, bounded image loading and editable output. Handled loading, empty results, failure, retry and cancellation.', [['ML Kit integration', 'commit/e940edc'], ['Review and tests', 'commit/5c91aec'], ['Merged PR #7', 'pull/7']]),
    contribution('Receipt-to-wallet integration', 'Added labelled-field suggestions to the existing registration form, user confirmation, and tests for ambiguous inputs.', [['Receipt review commit', `commit/${reviewRevision}`], ['Merged PR #9', 'pull/9']]),
    contribution('Android CI', 'Configured unit tests, lint and debug APK artifact generation.', [['CI commit', 'commit/d35bb7e'], ['Merged PR #5', 'pull/5']]),
    contribution('Retailer access after reconnecting', 'I added automatic retries for failed retailer access checks when connectivity returns. I also added tests for reconnecting in the same session and cancelling a pending retry when the session ends.', [['Retry logic and session tests', 'commit/f18f6a9d626e7368f9dd5f8d1c5d92475df09746']])
  ],
  teamContributions: [
    contribution('Ilmam', 'Built the application foundation, dashboard, authentication UI, manual registration, product details, document functionality and local claim workflow.', [['Merged claim PR #10', 'pull/10']])
  ],
  InteractiveDemo: WarrioOcrLab,
  demoBeforeStack: true,
  collapseEvidence: true,
  stack: {
    'Android UI': ['Kotlin', 'Jetpack Compose', 'Material 3', 'Navigation Compose', 'AndroidX ViewModel'],
    'Receipt processing': ['Google ML Kit Text Recognition', 'Android Photo Picker'],
    'Build and testing': ['Gradle', 'JUnit 4', 'GitHub Actions']
  },
  verification: {
    title: 'Testing & Validation',
    summary: 'The audited main revision passed 44 unit tests and the receipt-review revision passed 37. Both debug APK builds succeeded. Android lint was blocked by a missing offline dependency.',
    checks: [
      'Native ML Kit OCR ran on a Pixel 10 emulator with a synthetic receipt.',
      'Review, serial correction and same-session registration were verified. Relaunching cleared the wallet.'
    ],
    links: [
      { label: 'Audited Kotlin parser', url: `${main}/app/src/main/java/com/warrio/app/ui/product/ReceiptProductDraft.kt` },
      { label: 'Kotlin parser tests', url: `${main}/app/src/test/java/com/warrio/app/ui/product/ReceiptProductDraftTest.kt` },
      { label: 'Receipt-review revision', url: `${warrioRepository}/tree/${reviewRevision}` }
    ]
  },
  limitations: [
    'The Android UI is in active development. The build shown in the screenshots used a local authentication stub and stored wallet records for the current session only.',
    'Audited main has no in-app camera capture, durable storage, search, filtering, expiry tracking or scheduled reminders.',
    'Claims are local prototype records. Physical-device behavior and OCR accuracy metrics remain unverified.'
  ]
};
