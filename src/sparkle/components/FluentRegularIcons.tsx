import React from "react";
import {
  Accessibility24Regular,
  AddCircleRegular,
  AddRegular,
  AddSquareRegular,
  AirplaneRegular,
  AlertOffRegular,
  AlertRegular,
  AppFolderRegular,
  AppGenericRegular,
  Apps24Regular,
  ArrowClockwise48Regular,
  ArrowCounterclockwiseRegular,
  ArrowDownloadRegular,
  ArrowEnterLeftRegular,
  ArrowLeftRegular,
  ArrowRedoRegular,
  ArrowRepeat1Regular,
  ArrowRepeatAllRegular,
  ArrowRightRegular,
  ArrowShuffleRegular,
  ArrowSortRegular,
  ArrowSwapRegular,
  ArrowUndoRegular,
  ArrowUpRegular,
  ArrowUploadRegular,
  AttachRegular,
  BackspaceRegular,
  Battery824Regular,
  BatteryChargeRegular,
  BeakerRegular,
  BluetoothRegular,
  BookOpenRegular,
  BookmarkRegular,
  BugRegular,
  CalculatorRegular,
  CalendarClock24Regular,
  CalendarRegular,
  CameraRegular,
  ChatRegular,
  CheckboxCheckedRegular,
  CheckmarkCircleRegular,
  CheckmarkRegular,
  ChevronDownRegular,
  ChevronLeftRegular,
  ChevronRightRegular,
  ChevronUpRegular,
  CircleRegular,
  ClearFormattingRegular,
  ClipboardBulletListLtrRegular,
  ClipboardPasteRegular,
  ClockAlarmRegular,
  ClockRegular,
  ClosedCaptionRegular,
  CloudArrowDownRegular,
  CloudArrowUpRegular,
  CloudRegular,
  CodeRegular,
  CodeTextRegular,
  ColorRegular,
  CommentAddRegular,
  CompassNorthwestRegular,
  ComposeRegular,
  CopyRegular,
  CursorClickRegular,
  CursorHoverRegular,
  CursorRegular,
  CutRegular,
  DeleteRegular,
  Desktop24Regular,
  DesktopSignalRegular,
  DismissCircleRegular,
  DismissRegular,
  DocumentAddRegular,
  DocumentArrowDownRegular,
  DocumentCssRegular,
  DocumentMultipleRegular,
  DocumentTableRegular,
  DocumentTextRegular,
  DoorArrowLeftRegular,
  EditRegular,
  EmojiRegular,
  EraserRegular,
  ErrorCircleRegular,
  EyeOffRegular,
  EyeRegular,
  EyedropperRegular,
  FilmstripRegular,
  FilterRegular,
  FireRegular,
  FlagRegular,
  FolderAddRegular,
  FolderListRegular,
  FolderOpenRegular,
  FolderRegular,
  FolderZipRegular,
  FullScreenMaximizeRegular,
  FullScreenMinimizeRegular,
  GamesRegular,
  GaugeRegular,
  GlobeRegular,
  GridDotsRegular,
  GridRegular,
  HandRightRegular,
  HardDriveRegular,
  HeadphonesRegular,
  HeartRegular,
  HighlightRegular,
  HistoryRegular,
  HourglassRegular,
  ImageAddRegular,
  ImageMultipleRegular,
  ImageRegular,
  InfoRegular,
  KeyRegular,
  KeyboardRegular,
  LaptopRegular,
  LayerRegular,
  LayoutColumnTwoRegular,
  LeafOneRegular,
  LightbulbRegular,
  LinkRegular,
  LiveRegular,
  LocationRegular,
  LockClosedRegular,
  LockOpenRegular,
  MailRegular,
  MaximizeRegular,
  MegaphoneRegular,
  MicOffRegular,
  MicRegular,
  MoreHorizontalRegular,
  MusicNote2PlayRegular,
  MusicNote2Regular,
  MyLocationRegular,
  NavigationRegular,
  NewsRegular,
  NoteRegular,
  OpenRegular,
  OptionsRegular,
  PaintBrush24Regular,
  PaintBucketRegular,
  PanelBottomRegular,
  PanelLeftRegular,
  PanelRightRegular,
  PauseRegular,
  PenRegular,
  PeopleRegular,
  PersonAvailableRegular,
  PersonRegular,
  PhoneRegular,
  PictureInPictureRegular,
  PinOffRegular,
  PinRegular,
  PlayRegular,
  PowerRegular,
  PreviousRegular,
  NextRegular,
  PrintRegular,
  ProhibitedRegular,
  PulseRegular,
  QuestionCircleRegular,
  RadioButtonRegular,
  ReOrderDotsHorizontalRegular,
  ReOrderDotsVerticalRegular,
  RecordRegular,
  RibbonRegular,
  SaveRegular,
  ScaleFitRegular,
  ScanTextRegular,
  SearchRegular,
  SearchSparkle24Regular,
  ServerRegular,
  SettingsRegular,
  ShapesRegular,
  ShareRegular,
  ShieldCheckmarkRegular,
  ShieldErrorRegular,
  ShieldRegular,
  SlideTextRegular,
  SparkleRegular,
  Speaker1Regular,
  Speaker2Regular,
  SpeakerMuteRegular,
  SpinnerIosRegular,
  SplitVerticalRegular,
  SquareRegular,
  Star24Regular,
  SubtractRegular,
  TableRegular,
  TabletRegular,
  TagRegular,
  TargetRegular,
  TextAlignCenterRegular,
  TextAlignJustifyRegular,
  TextAlignLeftRegular,
  TextAlignRightRegular,
  TextBoldRegular,
  TextBulletListRegular,
  TextBulletListTreeRegular,
  TextFontRegular,
  TextHeader1Regular,
  TextHeader2Regular,
  TextIndentDecreaseRegular,
  TextIndentIncreaseRegular,
  TextItalicRegular,
  TextNumberListLtrRegular,
  TextQuoteRegular,
  TextStrikethroughRegular,
  TextUnderlineRegular,
  TextWrapRegular,
  ThumbDislikeRegular,
  ThumbLikeRegular,
  TimerRegular,
  ToggleRightRegular,
  TriangleRegular,
  TvRegular,
  VideoRegular,
  WarningRegular,
  WeatherHumidityRegular,
  WeatherMoonRegular,
  WeatherPartlyCloudyDayRegular,
  WeatherRainRegular,
  WeatherSquallsRegular,
  WeatherSunnyHighRegular,
  WeatherSunnyLowRegular,
  WeatherSunnyRegular,
  Wifi124Regular,
  WifiOffRegular,
  WindowConsoleRegular,
  WindowHeaderHorizontalRegular,
  WrenchRegular,
  WrenchScrewdriverRegular,
  ZoomInRegular,
  ZoomOutRegular,
  type FluentIconsProps,
} from "@fluentui/react-icons";

export interface FluentRegularIconProps extends Omit<FluentIconsProps, "ref"> {
  size?: number | string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
  color?: string;
}

export type FluentRegularIcon = React.FC<FluentRegularIconProps>;
export type LucideIcon = FluentRegularIcon;

function createFluentRegular(
  IconComponent: React.ComponentType<FluentIconsProps>,
  extraProps?: Record<string, unknown>,
): FluentRegularIcon {
  const Wrapped: FluentRegularIcon = ({
    size,
    strokeWidth: _strokeWidth,
    absoluteStrokeWidth: _absoluteStrokeWidth,
    color,
    className = "",
    style,
    ...rest
  }) => {
    const mergedStyle: React.CSSProperties | undefined =
      size !== undefined || color !== undefined || style !== undefined
        ? {
            ...(size !== undefined ? { width: size, height: size, fontSize: size } : {}),
            ...(color !== undefined ? { color } : {}),
            ...style,
          }
        : undefined;

    return (
      <IconComponent
        {...(extraProps as Record<string, unknown>)}
        {...rest}
        className={`fluent-ui-regular ${className}`.trim()}
        style={mergedStyle}
      />
    );
  };

  Wrapped.displayName = `Fluent(${IconComponent.displayName || IconComponent.name || "Regular"})`;
  return Wrapped;
}

export const Accessibility = createFluentRegular(Accessibility24Regular);
export const Activity = createFluentRegular(PulseRegular);
export const AlarmClock = createFluentRegular(ClockAlarmRegular);
export const AlertCircle = createFluentRegular(ErrorCircleRegular);
export const AlertTriangle = createFluentRegular(WarningRegular);
export const AlignCenter = createFluentRegular(TextAlignCenterRegular);
export const AlignJustify = createFluentRegular(TextAlignJustifyRegular);
export const AlignLeft = createFluentRegular(TextAlignLeftRegular);
export const AlignRight = createFluentRegular(TextAlignRightRegular);
export const AppWindow = createFluentRegular(AppGenericRegular);
export const Apps = createFluentRegular(Apps24Regular);
export const ArrowBigUp = createFluentRegular(ArrowUpRegular);
export const ArrowLeft = createFluentRegular(ArrowLeftRegular);
export const ArrowRight = createFluentRegular(ArrowRightRegular);
export const ArrowRightLeft = createFluentRegular(ArrowSwapRegular);
export const ArrowUp = createFluentRegular(ArrowUpRegular);
export const ArrowUpDown = createFluentRegular(ArrowSortRegular);
export const ArrowUpToLine = createFluentRegular(ArrowUploadRegular);
export const Award = createFluentRegular(RibbonRegular);
export const Battery8 = createFluentRegular(Battery824Regular);
export const BatteryCharging = createFluentRegular(BatteryChargeRegular);
export const Bell = createFluentRegular(AlertRegular);
export const BellOff = createFluentRegular(AlertOffRegular);
export const Bluetooth = createFluentRegular(BluetoothRegular);
export const Bold = createFluentRegular(TextBoldRegular);
export const BookOpen = createFluentRegular(BookOpenRegular);
export const Bookmark = createFluentRegular(BookmarkRegular);
export const Brush = createFluentRegular(PaintBrush24Regular);
export const Bug = createFluentRegular(BugRegular);
export const Calculator = createFluentRegular(CalculatorRegular);
export const Calendar = createFluentRegular(CalendarRegular);
export const CalendarClock = createFluentRegular(CalendarClock24Regular);
export const Camera = createFluentRegular(CameraRegular);
export const Check = createFluentRegular(CheckmarkRegular);
export const CheckCircle2 = createFluentRegular(CheckmarkCircleRegular);
export const CheckSquare = createFluentRegular(CheckboxCheckedRegular);
export const ChevronDown = createFluentRegular(ChevronDownRegular);
export const ChevronDownIcon = ChevronDown;
export const ChevronLeft = createFluentRegular(ChevronLeftRegular);
export const ChevronLeftIcon = ChevronLeft;
export const ChevronRight = createFluentRegular(ChevronRightRegular);
export const ChevronRightIcon = ChevronRight;
export const ChevronUp = createFluentRegular(ChevronUpRegular);
export const Circle = createFluentRegular(CircleRegular);
export const CircleDot = createFluentRegular(RadioButtonRegular);
export const ClipboardList = createFluentRegular(ClipboardBulletListLtrRegular);
export const ClipboardPaste = createFluentRegular(ClipboardPasteRegular);
export const Clock = createFluentRegular(ClockRegular);
export const Clock3 = createFluentRegular(ClockRegular);
export const Cloud = createFluentRegular(CloudRegular);
export const CloudRain = createFluentRegular(WeatherRainRegular);
export const CloudSun = createFluentRegular(WeatherPartlyCloudyDayRegular);
export const Code = createFluentRegular(CodeRegular);
export const Code2 = createFluentRegular(CodeRegular);
export const Columns2 = createFluentRegular(SplitVerticalRegular);
export const Compass = createFluentRegular(CompassNorthwestRegular);
export const Construction = createFluentRegular(WrenchScrewdriverRegular);
export const Copy = createFluentRegular(CopyRegular);
export const CornerDownLeft = createFluentRegular(ArrowEnterLeftRegular);
export const Delete = createFluentRegular(BackspaceRegular);
export const Disc = createFluentRegular(RecordRegular);
export const DoorOpen = createFluentRegular(DoorArrowLeftRegular);
export const Download = createFluentRegular(ArrowDownloadRegular);
export const DownloadCloud = createFluentRegular(CloudArrowDownRegular);
export const Droplets = createFluentRegular(WeatherHumidityRegular);
export const Edit3 = createFluentRegular(EditRegular);
export const Eraser = createFluentRegular(EraserRegular);
export const ExternalLink = createFluentRegular(OpenRegular);
export const Eye = createFluentRegular(EyeRegular);
export const EyeOff = createFluentRegular(EyeOffRegular);
export const FileArchive = createFluentRegular(FolderZipRegular);
export const FileCode = createFluentRegular(DocumentCssRegular);
export const FileCode2 = createFluentRegular(CodeTextRegular);
export const FileDown = createFluentRegular(DocumentArrowDownRegular);
export const FilePlus = createFluentRegular(DocumentAddRegular);
export const FilePlus2 = createFluentRegular(DocumentAddRegular);
export const FileSpreadsheet = createFluentRegular(DocumentTableRegular);
export const FileText = createFluentRegular(DocumentTextRegular);
export const Files = createFluentRegular(DocumentMultipleRegular);
export const Film = createFluentRegular(FilmstripRegular);
export const Filter = createFluentRegular(FilterRegular);
export const Flag = createFluentRegular(FlagRegular);
export const Flame = createFluentRegular(FireRegular);
export const FlaskConical = createFluentRegular(BeakerRegular);
export const Folder = createFluentRegular(FolderRegular);
export const FolderOpen = createFluentRegular(FolderOpenRegular);
export const FolderPlus = createFluentRegular(FolderAddRegular);
export const FolderTree = createFluentRegular(FolderListRegular);
export const Gamepad2 = createFluentRegular(GamesRegular);
export const Gauge = createFluentRegular(GaugeRegular);
export const Globe = createFluentRegular(GlobeRegular);
export const Grid = createFluentRegular(GridRegular);
export const Grid3X3 = createFluentRegular(GridRegular);
export const GripHorizontal = createFluentRegular(ReOrderDotsHorizontalRegular);
export const GripVertical = createFluentRegular(ReOrderDotsVerticalRegular);
export const Hand = createFluentRegular(HandRightRegular);
export const HardDrive = createFluentRegular(HardDriveRegular);
export const Heading = createFluentRegular(TextHeader1Regular);
export const Heading1 = createFluentRegular(TextHeader1Regular);
export const Heading2 = createFluentRegular(TextHeader2Regular);
export const Headphones = createFluentRegular(HeadphonesRegular);
export const Heart = createFluentRegular(HeartRegular);
export const HelpCircle = createFluentRegular(QuestionCircleRegular);
export const Highlighter = createFluentRegular(HighlightRegular);
export const History = createFluentRegular(HistoryRegular);
export const Hourglass = createFluentRegular(HourglassRegular);
export const Image = createFluentRegular(ImageRegular);
export const ImagePlus = createFluentRegular(ImageAddRegular);
export const Images = createFluentRegular(ImageMultipleRegular);
export const IndentDecrease = createFluentRegular(TextIndentDecreaseRegular);
export const IndentIncrease = createFluentRegular(TextIndentIncreaseRegular);
export const Info = createFluentRegular(InfoRegular);
export const Italic = createFluentRegular(TextItalicRegular);
export const KeyRound = createFluentRegular(KeyRegular);
export const Keyboard = createFluentRegular(KeyboardRegular);
export const Laptop = createFluentRegular(LaptopRegular);
export const Layers = createFluentRegular(LayerRegular);
export const LayoutGrid = createFluentRegular(GridDotsRegular);
export const LayoutTemplate = createFluentRegular(LayoutColumnTwoRegular);
export const Leaf = createFluentRegular(LeafOneRegular);
export const Lightbulb = createFluentRegular(LightbulbRegular);
export const Link = createFluentRegular(LinkRegular);
export const Link2 = createFluentRegular(LinkRegular);
export const List = createFluentRegular(TextBulletListRegular);
export const ListMusic = createFluentRegular(MusicNote2PlayRegular);
export const ListOrdered = createFluentRegular(TextNumberListLtrRegular);
export const ListTree = createFluentRegular(TextBulletListTreeRegular);
export const Loader2 = createFluentRegular(SpinnerIosRegular);
export const LocateFixed = createFluentRegular(MyLocationRegular);
export const Lock = createFluentRegular(LockClosedRegular);
export const LockKeyhole = createFluentRegular(LockClosedRegular);
export const Mail = createFluentRegular(MailRegular);
export const MapPin = createFluentRegular(LocationRegular);
export const Maximize = createFluentRegular(MaximizeRegular);
export const Maximize2 = createFluentRegular(FullScreenMaximizeRegular);
export const Megaphone = createFluentRegular(MegaphoneRegular);
export const Menu = createFluentRegular(NavigationRegular);
export const MessageSquare = createFluentRegular(ChatRegular);
export const MessageSquarePlus = createFluentRegular(CommentAddRegular);
export const Mic = createFluentRegular(MicRegular);
export const MicOff = createFluentRegular(MicOffRegular);
export const Minimize = createFluentRegular(FullScreenMinimizeRegular);
export const Minimize2 = createFluentRegular(FullScreenMinimizeRegular);
export const Minus = createFluentRegular(SubtractRegular);
export const Monitor = createFluentRegular(Desktop24Regular);
export const Moon = createFluentRegular(WeatherMoonRegular);
export const MoreHorizontal = createFluentRegular(MoreHorizontalRegular);
export const MousePointer2 = createFluentRegular(CursorRegular);
export const MousePointerClick = createFluentRegular(CursorClickRegular);
export const Music = createFluentRegular(MusicNote2Regular);
export const Newspaper = createFluentRegular(NewsRegular);
export const OctagonX = createFluentRegular(DismissCircleRegular);
export const PaintBucket = createFluentRegular(PaintBucketRegular);
export const Paintbrush = createFluentRegular(PaintBrush24Regular);
export const Palette = createFluentRegular(ColorRegular);
export const PanelBottom = createFluentRegular(PanelBottomRegular);
export const PanelLeft = createFluentRegular(PanelLeftRegular);
export const PanelRight = createFluentRegular(PanelRightRegular);
export const PanelTop = createFluentRegular(WindowHeaderHorizontalRegular);
export const PanelsTopLeft = createFluentRegular(AppFolderRegular);
export const Paperclip = createFluentRegular(AttachRegular);
export const Pause = createFluentRegular(PauseRegular);
export const PenLine = createFluentRegular(EditRegular);
export const PenTool = createFluentRegular(PenRegular);
export const Pencil = createFluentRegular(EditRegular);
export const PictureInPicture2 = createFluentRegular(PictureInPictureRegular);
export const Pin = createFluentRegular(PinRegular);
export const PinOff = createFluentRegular(PinOffRegular);
export const Pipette = createFluentRegular(EyedropperRegular);
export const Plane = createFluentRegular(AirplaneRegular);
export const Play = createFluentRegular(PlayRegular);
export const Plus = createFluentRegular(AddRegular);
export const PlusCircle = createFluentRegular(AddCircleRegular);
export const PlusSquare = createFluentRegular(AddSquareRegular);
export const Pointer = createFluentRegular(CursorHoverRegular);
export const Power = createFluentRegular(PowerRegular);
export const Presentation = createFluentRegular(SlideTextRegular);
export const Printer = createFluentRegular(PrintRegular);
export const Quote = createFluentRegular(TextQuoteRegular);
export const Radio = createFluentRegular(LiveRegular);
export const Ratio = createFluentRegular(ScaleFitRegular);
export const Redo2 = createFluentRegular(ArrowRedoRegular);
export const RefreshCw = createFluentRegular(ArrowClockwise48Regular);
export const RemoveFormatting = createFluentRegular(ClearFormattingRegular);
export const Repeat = createFluentRegular(ArrowRepeatAllRegular);
export const Repeat1 = createFluentRegular(ArrowRepeat1Regular);
export const Replace = createFluentRegular(ArrowSwapRegular);
export const RotateCcw = createFluentRegular(ArrowCounterclockwiseRegular);
export const RotateCw = createFluentRegular(ArrowClockwise48Regular);
export const Satellite = createFluentRegular(DesktopSignalRegular);
export const Save = createFluentRegular(SaveRegular);
export const ScanText = createFluentRegular(ScanTextRegular);
export const Scissors = createFluentRegular(CutRegular);
export const Search = createFluentRegular(SearchRegular);
export const SearchSparkle = createFluentRegular(SearchSparkle24Regular);
export const Server = createFluentRegular(ServerRegular);
export const Settings = createFluentRegular(SettingsRegular);
export const Settings2 = createFluentRegular(OptionsRegular);
export const Shapes = createFluentRegular(ShapesRegular);
export const Share2 = createFluentRegular(ShareRegular);
export const Shield = createFluentRegular(ShieldRegular);
export const ShieldAlert = createFluentRegular(ShieldErrorRegular);
export const ShieldCheck = createFluentRegular(ShieldCheckmarkRegular);
export const Shuffle = createFluentRegular(ArrowShuffleRegular);
export const SkipBack = createFluentRegular(PreviousRegular);
export const SkipForward = createFluentRegular(NextRegular);
export const Slash = createFluentRegular(ProhibitedRegular);
export const Sliders = createFluentRegular(OptionsRegular);
export const SlidersHorizontal = createFluentRegular(OptionsRegular);
export const Smartphone = createFluentRegular(PhoneRegular);
export const Smile = createFluentRegular(EmojiRegular);
export const Sparkles = createFluentRegular(SparkleRegular);
export const Square = createFluentRegular(SquareRegular);
export const SquarePen = createFluentRegular(ComposeRegular);
export const Star = createFluentRegular(Star24Regular);
export const StickyNote = createFluentRegular(NoteRegular);
export const Strikethrough = createFluentRegular(TextStrikethroughRegular);
export const Subtitles = createFluentRegular(ClosedCaptionRegular);
export const Sun = createFluentRegular(WeatherSunnyRegular);
export const Sunrise = createFluentRegular(WeatherSunnyLowRegular);
export const Sunset = createFluentRegular(WeatherSunnyHighRegular);
export const Table2 = createFluentRegular(TableRegular);
export const Tablet = createFluentRegular(TabletRegular);
export const Tag = createFluentRegular(TagRegular);
export const Target = createFluentRegular(TargetRegular);
export const Terminal = createFluentRegular(WindowConsoleRegular);
export const ThumbsDown = createFluentRegular(ThumbDislikeRegular);
export const ThumbsUp = createFluentRegular(ThumbLikeRegular);
export const Timer = createFluentRegular(TimerRegular);
export const ToggleRight = createFluentRegular(ToggleRightRegular);
export const Trash2 = createFluentRegular(DeleteRegular);
export const Triangle = createFluentRegular(TriangleRegular);
export const Tv = createFluentRegular(TvRegular);
export const Type = createFluentRegular(TextFontRegular);
export const Underline = createFluentRegular(TextUnderlineRegular);
export const Undo2 = createFluentRegular(ArrowUndoRegular);
export const Unlock = createFluentRegular(LockOpenRegular);
export const Upload = createFluentRegular(ArrowUploadRegular);
export const UploadCloud = createFluentRegular(CloudArrowUpRegular);
export const User = createFluentRegular(PersonRegular);
export const UserCheck = createFluentRegular(PersonAvailableRegular);
export const UserRound = createFluentRegular(PersonRegular);
export const Users = createFluentRegular(PeopleRegular);
export const Video = createFluentRegular(VideoRegular);
export const Volume1 = createFluentRegular(Speaker1Regular);
export const Volume2 = createFluentRegular(Speaker2Regular);
export const VolumeX = createFluentRegular(SpeakerMuteRegular);
export const Wifi = createFluentRegular(Wifi124Regular);
export const WifiOff = createFluentRegular(WifiOffRegular);
export const Wind = createFluentRegular(WeatherSquallsRegular);
export const WrapText = createFluentRegular(TextWrapRegular);
export const Wrench = createFluentRegular(WrenchRegular);
export const X = createFluentRegular(DismissRegular, { "data-fluent-icon": "dismiss" });
export const ZoomIn = createFluentRegular(ZoomInRegular);
export const ZoomOut = createFluentRegular(ZoomOutRegular);
