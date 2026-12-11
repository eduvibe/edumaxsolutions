// Local Material Design Icons (Pictogrammers). No runtime font or CDN.
import React from 'react';
import {
  mdiAccessPoint,
  mdiAccountGroupOutline,
  mdiAlertOutline,
  mdiArchiveOutline,
  mdiArrowDown,
  mdiArrowLeft,
  mdiArrowRight,
  mdiArrowTopRight,
  mdiArrowUp,
  mdiAtom,
  mdiBankOutline,
  mdiBatteryCharging,
  mdiBatteryLow,
  mdiBatteryOutline,
  mdiBellOutline,
  mdiBookOpenPageVariantOutline,
  mdiBookshelf,
  mdiBullhornOutline,
  mdiCalendarMonthOutline,
  mdiCameraOutline,
  mdiCash,
  mdiChartBoxOutline,
  mdiCheck,
  mdiCheckAll,
  mdiCheckCircleOutline,
  mdiChevronDown,
  mdiChevronRight,
  mdiClipboardListOutline,
  mdiClipboardOutline,
  mdiClockTimeThreeOutline,
  mdiCalculatorVariant,
  mdiClose,
  mdiCloseCircleOutline,
  mdiCogOutline,
  mdiCompassOutline,
  mdiContentCopy,
  mdiCreditCardOutline,
  mdiDatabaseOutline,
  mdiDockBottom,
  mdiDockLeft,
  mdiDockRight,
  mdiDockTop,
  mdiDomain,
  mdiEarth,
  mdiEyeOffOutline,
  mdiEyeOutline,
  mdiFaceRecognition,
  mdiFeather,
  mdiFileDocumentOutline,
  mdiFileImportOutline,
  mdiFileKeyOutline,
  mdiFlagOutline,
  mdiFlaskOutline,
  mdiFormatBold,
  mdiFormatItalic,
  mdiFormatListChecks,
  mdiFormatSubscript,
  mdiFormatSuperscript,
  mdiFormatUnderline,
  mdiFullscreen,
  mdiFullscreenExit,
  mdiHarddisk,
  mdiImagePlusOutline,
  mdiInboxOutline,
  mdiKeyOutline,
  mdiKeyboardOutline,
  mdiLanConnect,
  mdiLeaf,
  mdiLoading,
  mdiLockOutline,
  mdiLogout,
  mdiMagnify,
  mdiMenu,
  mdiMinusCircleOutline,
  mdiMonitor,
  mdiMusicNoteOutline,
  mdiOfficeBuildingOutline,
  mdiOpenInNew,
  mdiPaletteOutline,
  mdiPencilOutline,
  mdiPlus,
  mdiPulse,
  mdiRadioboxMarked,
  mdiRefresh,
  mdiSchoolOutline,
  mdiScriptTextOutline,
  mdiServerOutline,
  mdiShieldCheckOutline,
  mdiShuffleVariant,
  mdiSigma,
  mdiTextBoxEditOutline,
  mdiTranslate,
  mdiTrashCanOutline,
  mdiTrayArrowDown,
  mdiTrayArrowUp,
  mdiTuneVariant,
  mdiVideoOffOutline,
  mdiViewDashboardOutline,
  mdiVolumeHigh,
  mdiVolumeMute,
  mdiWifi,
  mdiWifiOff,
} from '@mdi/js';
function glyph(d) {
  return function MaterialIcon({ size = 24, ...props }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        focusable="false"
        aria-hidden="true"
        {...props}
      >
        <path d={d} />
      </svg>
    );
  };
}
export const Activity = glyph(mdiPulse);
export const Archive = glyph(mdiArchiveOutline);
export const ArrowDown = glyph(mdiArrowDown);
export const ArrowLeft = glyph(mdiArrowLeft);
export const ArrowRight = glyph(mdiArrowRight);
export const ArrowUp = glyph(mdiArrowUp);
export const ArrowUpRight = glyph(mdiArrowTopRight);
export const Atom = glyph(mdiAtom);
export const Banknote = glyph(mdiCash);
export const Battery = glyph(mdiBatteryOutline);
export const BatteryCharging = glyph(mdiBatteryCharging);
export const BatteryLow = glyph(mdiBatteryLow);
export const Bell = glyph(mdiBellOutline);
export const Bold = glyph(mdiFormatBold);
export const BookOpen = glyph(mdiBookOpenPageVariantOutline);
export const Building2 = glyph(mdiOfficeBuildingOutline);
export const CalendarDays = glyph(mdiCalendarMonthOutline);
export const Camera = glyph(mdiCameraOutline);
export const ChartColumn = glyph(mdiChartBoxOutline);
export const Check = glyph(mdiCheck);
export const CheckCheck = glyph(mdiCheckAll);
export const CheckCircle2 = glyph(mdiCheckCircleOutline);
export const ChevronDown = glyph(mdiChevronDown);
export const ChevronRight = glyph(mdiChevronRight);
export const CircleCheck = glyph(mdiCheckCircleOutline);
export const CircleDot = glyph(mdiRadioboxMarked);
export const CircleMinus = glyph(mdiMinusCircleOutline);
export const CircleX = glyph(mdiCloseCircleOutline);
export const Clipboard = glyph(mdiClipboardOutline);
export const ClipboardList = glyph(mdiClipboardListOutline);
export const Clock3 = glyph(mdiClockTimeThreeOutline);
export const Compass = glyph(mdiCompassOutline);
export const Copy = glyph(mdiContentCopy);
export const CreditCard = glyph(mdiCreditCardOutline);
export const Database = glyph(mdiDatabaseOutline);
export const Download = glyph(mdiTrayArrowDown);
export const Expand = glyph(mdiFullscreen);
export const ExternalLink = glyph(mdiOpenInNew);
export const Eye = glyph(mdiEyeOutline);
export const EyeOff = glyph(mdiEyeOffOutline);
export const Feather = glyph(mdiFeather);
export const FileInput = glyph(mdiFileImportOutline);
export const FileKey2 = glyph(mdiFileKeyOutline);
export const FileText = glyph(mdiFileDocumentOutline);
export const Flag = glyph(mdiFlagOutline);
export const FlaskConical = glyph(mdiFlaskOutline);
export const Globe = glyph(mdiEarth);
export const GraduationCap = glyph(mdiSchoolOutline);
export const HardDrive = glyph(mdiHarddisk);
export const ImagePlus = glyph(mdiImagePlusOutline);
export const Inbox = glyph(mdiInboxOutline);
export const Italic = glyph(mdiFormatItalic);
export const KeyRound = glyph(mdiKeyOutline);
export const Keyboard = glyph(mdiKeyboardOutline);
export const Landmark = glyph(mdiBankOutline);
export const Languages = glyph(mdiTranslate);
export const LayoutDashboard = glyph(mdiViewDashboardOutline);
export const Leaf = glyph(mdiLeaf);
export const Library = glyph(mdiBookshelf);
export const ListChecks = glyph(mdiFormatListChecks);
export const LoaderCircle = glyph(mdiLoading);
export const LockKeyhole = glyph(mdiLockOutline);
export const LogOut = glyph(mdiLogout);
export const Megaphone = glyph(mdiBullhornOutline);
export const Menu = glyph(mdiMenu);
export const Minimize = glyph(mdiFullscreenExit);
export const Monitor = glyph(mdiMonitor);
export const Music = glyph(mdiMusicNoteOutline);
export const Network = glyph(mdiLanConnect);
export const Palette = glyph(mdiPaletteOutline);
export const PanelBottom = glyph(mdiDockBottom);
export const PanelLeft = glyph(mdiDockLeft);
export const PanelRight = glyph(mdiDockRight);
export const PanelTop = glyph(mdiDockTop);
export const PenLine = glyph(mdiTextBoxEditOutline);
export const PencilLine = glyph(mdiPencilOutline);
export const Plus = glyph(mdiPlus);
export const Radio = glyph(mdiAccessPoint);
export const RefreshCw = glyph(mdiRefresh);
export const ScanFace = glyph(mdiFaceRecognition);
export const School = glyph(mdiDomain);
export const ScrollText = glyph(mdiScriptTextOutline);
export const Search = glyph(mdiMagnify);
export const Server = glyph(mdiServerOutline);
export const Settings2 = glyph(mdiCogOutline);
export const ShieldCheck = glyph(mdiShieldCheckOutline);
export const Shuffle = glyph(mdiShuffleVariant);
export const Sigma = glyph(mdiSigma);
export const SlidersHorizontal = glyph(mdiTuneVariant);
export const Subscript = glyph(mdiFormatSubscript);
export const Superscript = glyph(mdiFormatSuperscript);
export const Trash2 = glyph(mdiTrashCanOutline);
export const TriangleAlert = glyph(mdiAlertOutline);
export const Underline = glyph(mdiFormatUnderline);
export const Upload = glyph(mdiTrayArrowUp);
export const Users = glyph(mdiAccountGroupOutline);
export const VideoOff = glyph(mdiVideoOffOutline);
export const Volume2 = glyph(mdiVolumeHigh);
export const VolumeX = glyph(mdiVolumeMute);
export const Wifi = glyph(mdiWifi);
export const WifiOff = glyph(mdiWifiOff);
export const X = glyph(mdiClose);
export const Calculator = glyph(mdiCalculatorVariant);
