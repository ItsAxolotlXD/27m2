import React, { useId } from "react";

export type WeatherIconGroup = "all" | "clear" | "cloud" | "rain" | "snow";

export type TaskbarWeatherVariantId =
  | "sunny"
  | "cloud-weather"
  | "cloudy"
  | "partly-cloudy"
  | "partly-cloudy-night"
  | "clear-night"
  | "rain-showers-day"
  | "rain"
  | "thunderstorms"
  | "rain-snow"
  | "snow"
  | "fog"
  | "partly-sunny-showers-day"
  | "mostly-cloudy-showers-day"
  | "mostly-cloudy-tstorms-day"
  | "frigid"
  | "freezing"
  | "hazy-day"
  | "showers"
  | "ice"
  | "sleet"
  | "partly-sunny-tstorms-night"
  | "mostly-sunny-day"
  | "intermittent-clouds-day"
  | "partly-sunny-day"
  | "partly-sunny-tstorms-day"
  | "mostly-cloudy-flurries-day"
  | "partly-sunny-flurries-day"
  | "freezing-rain"
  | "mostly-clear-night"
  | "partly-clear-night"
  | "intermittent-clouds-night"
  | "hazy-night"
  | "partly-sunny-showers-night"
  | "mostly-cloudy-tstorms-night"
  | "wind"
  | "cold"
  | "drizzle";

export interface TaskbarWeatherVariant {
  id: TaskbarWeatherVariantId;
  name: string;
  group: Exclude<WeatherIconGroup, "all">;
  temp: number;
  condition: "cloudy" | "sunny" | "rain" | "partly";
  weatherCode?: number;
  isDay: boolean;
  description: string;
}

export const TASKBAR_WEATHER_VARIANTS: TaskbarWeatherVariant[] = [
  {
    id: "sunny",
    name: "Sunny",
    group: "clear",
    temp: 26,
    condition: "sunny",
    weatherCode: 0,
    isDay: true,
    description: "Trời nắng quang đãng ban ngày",
  },
  {
    id: "cloud-weather",
    name: "Cloud Weather",
    group: "cloud",
    temp: 21,
    condition: "cloudy",
    weatherCode: 3,
    isDay: true,
    description: "Một tầng mây trắng nhẹ",
  },
  {
    id: "cloudy",
    name: "Cloudy",
    group: "cloud",
    temp: 19,
    condition: "cloudy",
    weatherCode: 3,
    isDay: true,
    description: "Nhiều mây xếp lớp dày",
  },
  {
    id: "partly-cloudy",
    name: "Partly Cloudy",
    group: "cloud",
    temp: 24,
    condition: "partly",
    weatherCode: 2,
    isDay: true,
    description: "Ít mây có nắng ban ngày",
  },
  {
    id: "partly-cloudy-night",
    name: "Partly Cloudy Night",
    group: "cloud",
    temp: 19,
    condition: "partly",
    weatherCode: 2,
    isDay: false,
    description: "Ít mây ban đêm với trăng khuyết",
  },
  {
    id: "clear-night",
    name: "Clear Night",
    group: "clear",
    temp: 20,
    condition: "sunny",
    weatherCode: 0,
    isDay: false,
    description: "Đêm quang mây với mặt trăng vàng",
  },
  {
    id: "rain-showers-day",
    name: "Rain Showers Day",
    group: "rain",
    temp: 24,
    condition: "rain",
    weatherCode: 80,
    isDay: true,
    description: "Mưa rào nhẹ xen nắng ban ngày",
  },
  {
    id: "rain",
    name: "Rain",
    group: "rain",
    temp: 20,
    condition: "rain",
    weatherCode: 63,
    isDay: true,
    description: "Mưa đều nhiều mây với 3 giọt mưa",
  },
  {
    id: "thunderstorms",
    name: "Thunderstorms",
    group: "rain",
    temp: 23,
    condition: "rain",
    weatherCode: 95,
    isDay: true,
    description: "Mây dông kèm tia sét vàng",
  },
  {
    id: "rain-snow",
    name: "Rain Snow",
    group: "snow",
    temp: 2,
    condition: "rain",
    weatherCode: 68,
    isDay: true,
    description: "Mưa lạnh lẫn tuyết rơi",
  },
  {
    id: "snow",
    name: "Snow",
    group: "snow",
    temp: -2,
    condition: "cloudy",
    weatherCode: 73,
    isDay: true,
    description: "Tuyết rơi nhiều mây",
  },
  {
    id: "fog",
    name: "Fog",
    group: "cloud",
    temp: 16,
    condition: "cloudy",
    weatherCode: 45,
    isDay: true,
    description: "Sương mù dày hiệu ứng kính mờ",
  },
  {
    id: "partly-sunny-showers-day",
    name: "Partly Sunny Showers Day",
    group: "rain",
    temp: 25,
    condition: "rain",
    weatherCode: 81,
    isDay: true,
    description: "Nắng nhẹ xen mưa rào rải rác",
  },
  {
    id: "mostly-cloudy-showers-day",
    name: "Mostly Cloudy Showers Day",
    group: "rain",
    temp: 22,
    condition: "rain",
    weatherCode: 61,
    isDay: true,
    description: "Nhiều mây kèm mưa rào ban ngày",
  },
  {
    id: "mostly-cloudy-tstorms-day",
    name: "Mostly Cloudy TStorms Day",
    group: "rain",
    temp: 25,
    condition: "rain",
    weatherCode: 96,
    isDay: true,
    description: "Nhiều mây kèm dông sét ban ngày",
  },
  {
    id: "frigid",
    name: "Frigid",
    group: "snow",
    temp: -12,
    condition: "cloudy",
    weatherCode: 3,
    isDay: true,
    description: "Giá rét âm sâu nhiệt độ thấp",
  },
  {
    id: "freezing",
    name: "Freezing",
    group: "snow",
    temp: -5,
    condition: "cloudy",
    weatherCode: 56,
    isDay: true,
    description: "Đóng băng kèm nhũ băng lạnh",
  },
  {
    id: "hazy-day",
    name: "Hazy Day",
    group: "clear",
    temp: 29,
    condition: "sunny",
    weatherCode: 48,
    isDay: true,
    description: "Nắng mờ có lớp sương khói nhẹ",
  },
  {
    id: "showers",
    name: "Showers",
    group: "rain",
    temp: 21,
    condition: "rain",
    weatherCode: 53,
    isDay: true,
    description: "Mưa rào nhẹ 2 giọt",
  },
  {
    id: "ice",
    name: "Ice",
    group: "snow",
    temp: -1,
    condition: "cloudy",
    weatherCode: 77,
    isDay: true,
    description: "Mưa đá tinh thể băng sắc cạnh",
  },
  {
    id: "sleet",
    name: "Sleet",
    group: "snow",
    temp: 1,
    condition: "rain",
    weatherCode: 79,
    isDay: true,
    description: "Mưa băng hạt tròn",
  },
  {
    id: "partly-sunny-tstorms-night",
    name: "Partly Sunny TStorms Night",
    group: "rain",
    temp: 22,
    condition: "rain",
    weatherCode: 95,
    isDay: false,
    description: "Ít mây có dông sét ban đêm",
  },
  {
    id: "mostly-sunny-day",
    name: "Mostly Sunny Day",
    group: "clear",
    temp: 28,
    condition: "partly",
    weatherCode: 1,
    isDay: true,
    description: "Trời chủ yếu nắng với gợn mây nhỏ",
  },
  {
    id: "intermittent-clouds-day",
    name: "Intermittent Clouds Day",
    group: "cloud",
    temp: 26,
    condition: "partly",
    weatherCode: 2,
    isDay: true,
    description: "Nắng gián đoạn xen nhiều cụm mây nhỏ",
  },
  {
    id: "partly-sunny-day",
    name: "Partly Sunny Day",
    group: "cloud",
    temp: 25,
    condition: "partly",
    weatherCode: 2,
    isDay: true,
    description: "Nắng nhẹ phía sau đám mây giữa",
  },
  {
    id: "partly-sunny-tstorms-day",
    name: "Partly Sunny TStorms Day",
    group: "rain",
    temp: 27,
    condition: "rain",
    weatherCode: 97,
    isDay: true,
    description: "Nắng xen dông sét ban ngày",
  },
  {
    id: "mostly-cloudy-flurries-day",
    name: "Mostly Cloudy Flurries Day",
    group: "snow",
    temp: 0,
    condition: "cloudy",
    weatherCode: 85,
    isDay: true,
    description: "Nhiều mây có tuyết bay nhẹ ban ngày",
  },
  {
    id: "partly-sunny-flurries-day",
    name: "Partly Sunny Flurries Day",
    group: "snow",
    temp: 1,
    condition: "partly",
    weatherCode: 86,
    isDay: true,
    description: "Nắng nhẹ xen tuyết rơi thoáng qua",
  },
  {
    id: "freezing-rain",
    name: "Freezing Rain",
    group: "snow",
    temp: 0,
    condition: "rain",
    weatherCode: 66,
    isDay: true,
    description: "Mưa đóng băng lẫn hạt nước và tinh thể",
  },
  {
    id: "mostly-clear-night",
    name: "Mostly Clear Night",
    group: "clear",
    temp: 19,
    condition: "partly",
    weatherCode: 1,
    isDay: false,
    description: "Đêm gần như quang mây với cụm mây nhỏ",
  },
  {
    id: "partly-clear-night",
    name: "Partly Clear Night",
    group: "clear",
    temp: 18,
    condition: "partly",
    weatherCode: 1,
    isDay: false,
    description: "Đêm trăng sáng có mây nhẹ bên dưới",
  },
  {
    id: "intermittent-clouds-night",
    name: "Intermittent Clouds Night",
    group: "cloud",
    temp: 18,
    condition: "partly",
    weatherCode: 2,
    isDay: false,
    description: "Đêm có mây rải rác quanh mặt trăng",
  },
  {
    id: "hazy-night",
    name: "Hazy Night",
    group: "clear",
    temp: 20,
    condition: "sunny",
    weatherCode: 48,
    isDay: false,
    description: "Đêm trăng mờ trong làn sương khói",
  },
  {
    id: "partly-sunny-showers-night",
    name: "Partly Sunny Showers Night",
    group: "rain",
    temp: 20,
    condition: "rain",
    weatherCode: 80,
    isDay: false,
    description: "Đêm ít mây kèm mưa rào rải rác",
  },
  {
    id: "mostly-cloudy-tstorms-night",
    name: "Mostly Cloudy TStorms Night",
    group: "rain",
    temp: 21,
    condition: "rain",
    weatherCode: 96,
    isDay: false,
    description: "Đêm nhiều mây kèm dông sét",
  },
  {
    id: "wind",
    name: "Wind",
    group: "cloud",
    temp: 20,
    condition: "cloudy",
    weatherCode: 4,
    isDay: true,
    description: "Gió thổi mạnh với các luồng gió xoáy",
  },
  {
    id: "cold",
    name: "Cold",
    group: "snow",
    temp: -3,
    condition: "cloudy",
    weatherCode: 70,
    isDay: true,
    description: "Trời rét lạnh với băng giá và nhiệt kế thấp",
  },
  {
    id: "drizzle",
    name: "Drizzle",
    group: "rain",
    temp: 19,
    condition: "rain",
    weatherCode: 51,
    isDay: true,
    description: "Mưa phùn nhẹ với các hạt mưa nhỏ",
  },
];

export interface TaskbarWeatherIconProps {
  temp?: number;
  condition?: "cloudy" | "sunny" | "rain" | "partly";
  weatherCode?: number;
  isDay?: boolean;
  variant?: TaskbarWeatherVariantId;
  className?: string;
}

export function resolveWeatherVariantId({
  temp = 23,
  condition = "cloudy",
  weatherCode,
  isDay = true,
  variant,
}: Pick<
  TaskbarWeatherIconProps,
  "temp" | "condition" | "weatherCode" | "isDay" | "variant"
>): TaskbarWeatherVariantId {
  if (variant) return variant;

  if (typeof temp === "number" && temp <= -8) return "frigid";
  if (weatherCode === 56 || weatherCode === 57) return "freezing";
  if (weatherCode === 66 || weatherCode === 67) return "freezing-rain";
  if (weatherCode === 68 || weatherCode === 69) return "rain-snow";
  if (weatherCode === 77) return "ice";
  if (weatherCode === 79) return "sleet";
  if (weatherCode === 85) return "mostly-cloudy-flurries-day";
  if (weatherCode === 86) return "partly-sunny-flurries-day";
  if (weatherCode === 70) return "cold";
  if (weatherCode === 71 || weatherCode === 73 || weatherCode === 75) return "snow";

  if (typeof weatherCode === "number" && weatherCode >= 90) {
    if (weatherCode === 97)
      return isDay ? "partly-sunny-tstorms-day" : "partly-sunny-tstorms-night";
    if (weatherCode >= 96)
      return isDay ? "mostly-cloudy-tstorms-day" : "mostly-cloudy-tstorms-night";
    return isDay ? "thunderstorms" : "partly-sunny-tstorms-night";
  }

  if (typeof weatherCode === "number" && weatherCode >= 80) {
    if (weatherCode === 81)
      return isDay ? "partly-sunny-showers-day" : "partly-sunny-showers-night";
    return isDay ? "rain-showers-day" : "partly-sunny-showers-night";
  }

  if (weatherCode === 51 || weatherCode === 52) {
    return "drizzle";
  }

  if (typeof weatherCode === "number" && weatherCode >= 53 && weatherCode <= 55) {
    return "showers";
  }

  if (weatherCode === 4) {
    return "wind";
  }

  if ((typeof weatherCode === "number" && weatherCode >= 60) || condition === "rain") {
    if (isDay && weatherCode === 61) return "mostly-cloudy-showers-day";
    return "rain";
  }

  if (weatherCode === 48) {
    return isDay ? "hazy-day" : "hazy-night";
  }

  if (typeof weatherCode === "number" && weatherCode >= 45 && weatherCode < 50) {
    return "fog";
  }

  if (weatherCode === 1) {
    return isDay ? "mostly-sunny-day" : "mostly-clear-night";
  }

  if (condition === "sunny" || weatherCode === 0) {
    return isDay ? "sunny" : "clear-night";
  }

  if (condition === "partly" || weatherCode === 2) {
    return isDay ? "partly-cloudy" : "partly-cloudy-night";
  }

  return "cloudy";
}

export const TaskbarWeatherIcon: React.FC<TaskbarWeatherIconProps> = ({
  temp = 23,
  condition = "cloudy",
  weatherCode,
  isDay = true,
  variant,
  className = "w-6 h-6",
}) => {
  const uid = useId().replace(/:/g, "");
  const resolved = resolveWeatherVariantId({ temp, condition, weatherCode, isDay, variant });

  const shadowId = `${uid}_sh`;
  const sunId = `${uid}_sun`;
  const sunAuraId = `${uid}_sunaura`;
  const moonId = `${uid}_moon`;
  const cloudId = `${uid}_cloud`;
  const backCloudId = `${uid}_bcloud`;
  const dropId = `${uid}_drop`;
  const boltId = `${uid}_bolt`;
  const snowId = `${uid}_snow`;
  const iceLightId = `${uid}_icel`;
  const iceDarkId = `${uid}_iced`;
  const mercId = `${uid}_merc`;
  const fogId = `${uid}_fog`;
  const hazeId = `${uid}_haze`;
  const windId = `${uid}_wind`;
  const windSoftId = `${uid}_windsoft`;
  const coldAuraId = `${uid}_coldaura`;

  const renderSun = (cx: number, cy: number, r: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r * 1.38} fill={`url(#${sunAuraId})`} />
      <circle
        cx={cx}
        cy={cy}
        r={r * 1.1}
        fill="none"
        stroke="#FF921C"
        strokeOpacity="0.42"
        strokeWidth="1.4"
      />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${sunId})`} filter={`url(#${shadowId})`} />
    </g>
  );

  const renderCrescent = (cx: number, cy: number, scale = 1, rotate = 0) => (
    <g
      transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}
      filter={`url(#${shadowId})`}
    >
      <path
        d="M5 -14.4A15.2 15.2 0 1 0 14.4 5C1.8 8.2 -8.2 -1.8 5 -14.4Z"
        fill={`url(#${moonId})`}
      />
    </g>
  );

  // Clean pearlescent Windows Weather 3D cloud normalized to (0,0)-(40,24)
  const renderCloud = (tx: number, ty: number, scale = 1, fillId = cloudId, withShadow = true) => (
    <g
      transform={`translate(${tx}, ${ty}) scale(${scale})`}
      filter={withShadow ? `url(#${shadowId})` : undefined}
    >
      <path
        d="M8.5 23.5H31.5C36.4 23.5 40 19.8 40 15.1C40 10.9 36.8 7.5 32.7 7C30.8 2.8 26.5 0 21.5 0C15.1 0 9.9 4.7 9.1 10.8C4 11.1 0 15.1 0 20C0 22 3.8 23.5 8.5 23.5Z"
        fill={`url(#${fillId})`}
      />
      <path
        d="M8.8 22.8H31.2C35.7 22.8 39 19.4 39 15.1C39 11.2 35.9 8.1 32 7.7C30.3 3.7 26.3 1 21.5 1C15.6 1 10.7 5.3 9.9 11C5.2 11.3 1.4 14.9 1.4 19.3C1.4 21.3 4.6 22.8 8.8 22.8Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />
    </g>
  );

  const renderDrop = (cx: number, cy: number, scale = 1) => (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} filter={`url(#${shadowId})`}>
      <path
        d="M0 -6.2C0 -6.2 4.6 -0.2 4.6 2.8C4.6 5.4 2.55 7.4 0 7.4C-2.55 7.4 -4.6 5.4 -4.6 2.8C-4.6 -0.2 0 -6.2 0 -6.2Z"
        fill={`url(#${dropId})`}
      />
      <ellipse cx="-1.3" cy="2.1" rx="0.9" ry="1.8" fill="#E0F2FE" fillOpacity="0.72" />
    </g>
  );

  const renderBolt = (tx: number, ty: number, scale = 1) => (
    <g transform={`translate(${tx}, ${ty}) scale(${scale})`} filter={`url(#${shadowId})`}>
      <path
        d="M2.8 -8.8H-2.6L-5.6 1.4H-0.8L-4.2 10.5L6.5 -1.4H1.1L2.8 -8.8Z"
        fill={`url(#${boltId})`}
      />
    </g>
  );

  const renderSnowflake = (cx: number, cy: number, scale = 1) => (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} filter={`url(#${shadowId})`}>
      {[0, 60, 120].map((deg) => (
        <line
          key={deg}
          x1="0"
          y1="-5.2"
          x2="0"
          y2="5.2"
          transform={`rotate(${deg})`}
          stroke={`url(#${snowId})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      ))}
    </g>
  );

  const renderIceDiamond = (cx: number, cy: number, scale = 1, rotate = 0) => (
    <g
      transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}
      filter={`url(#${shadowId})`}
    >
      <polygon points="0,-6.2 4.6,0 0,6.2" fill={`url(#${iceDarkId})`} />
      <polygon points="0,-6.2 -4.6,0 0,6.2" fill={`url(#${iceLightId})`} />
    </g>
  );

  const renderSleetBall = (cx: number, cy: number, r = 4.1) => (
    <g filter={`url(#${shadowId})`}>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${dropId})`} />
      <circle
        cx={cx - r * 0.32}
        cy={cy - r * 0.32}
        r={r * 0.32}
        fill="#E0F2FE"
        fillOpacity="0.75"
      />
    </g>
  );

  const renderThermometer = (tx: number, ty: number, scale = 1) => (
    <g transform={`translate(${tx}, ${ty}) scale(${scale})`} filter={`url(#${shadowId})`}>
      <path d="M-3.4 -14A3.4 3.4 0 0 1 3.4 -14V4.5A6.6 6.6 0 1 1 -3.4 4.5V-14Z" fill="#F8FAFC" />
      <rect x="-1.6" y="-12.5" width="3.2" height="17" rx="1.6" fill="#CBD5E1" />
      <rect x="-1.4" y="-1.5" width="2.8" height="7.5" rx="1.4" fill={`url(#${mercId})`} />
      <circle cx="0" cy="9.6" r="4.2" fill={`url(#${mercId})`} />
      <circle cx="-1.3" cy="8.2" r="1.2" fill="#BAE6FD" fillOpacity="0.8" />
    </g>
  );

  const renderHazeWisps = () => (
    <g>
      <rect x="6" y="25" width="30" height="4.2" rx="2.1" fill={`url(#${hazeId})`} />
      <rect x="13" y="30.5" width="29" height="4.5" rx="2.25" fill={`url(#${hazeId})`} />
      <rect x="9" y="36" width="24" height="3.6" rx="1.8" fill={`url(#${hazeId})`} />
    </g>
  );

  return (
    <svg
      className={`${className} fluent-3d-icon shrink-0`}
      viewBox="0 0 48 48"
      fill="none"
      data-weather-variant={resolved}
    >
      <defs>
        <filter id={shadowId} x="-22%" y="-22%" width="144%" height="148%">
          <feDropShadow
            dx="0"
            dy="1.8"
            stdDeviation="1.4"
            floodColor="#0F172A"
            floodOpacity="0.28"
          />
        </filter>
        <radialGradient id={sunId} cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFD24C" />
          <stop offset="46%" stopColor="#FF8E14" />
          <stop offset="100%" stopColor="#EA5200" />
        </radialGradient>
        <radialGradient id={sunAuraId} cx="50%" cy="50%" r="50%">
          <stop offset="52%" stopColor="#FF8A18" stopOpacity="0.62" />
          <stop offset="76%" stopColor="#FF7A00" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFA726" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={moonId} x1="0" y1="-15" x2="14" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF275" />
          <stop offset="55%" stopColor="#FFD21E" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={cloudId} x1="16" y1="0" x2="26" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#EDF3FA" />
          <stop offset="100%" stopColor="#CBD9E8" />
        </linearGradient>
        <linearGradient
          id={backCloudId}
          x1="12"
          y1="0"
          x2="26"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E6EEF7" />
          <stop offset="100%" stopColor="#B0C2D6" />
        </linearGradient>
        <linearGradient id={dropId} x1="-4" y1="-5" x2="4" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93DBFF" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={boltId} x1="-4" y1="-8" x2="5" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE95C" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={snowId} x1="-5" y1="-5" x2="5" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient
          id={iceLightId}
          x1="-4"
          y1="-5"
          x2="0"
          y2="6"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <linearGradient id={iceDarkId} x1="0" y1="-5" x2="4" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={mercId} x1="-3" y1="-2" x2="3" y2="13" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={fogId} x1="6" y1="8" x2="42" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#CBD5E1" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={hazeId} x1="6" y1="0" x2="42" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="35%" stopColor="#F8FAFC" stopOpacity="0.82" />
          <stop offset="70%" stopColor="#E2E8F0" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={windId} x1="5" y1="8" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient
          id={windSoftId}
          x1="6"
          y1="24"
          x2="36"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <radialGradient id={coldAuraId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {resolved === "sunny" && renderSun(24, 24, 14)}

      {resolved === "clear-night" && renderCrescent(24.5, 24.5, 1.08, -6)}

      {resolved === "cloud-weather" && renderCloud(5, 13, 0.95)}

      {resolved === "cloudy" && (
        <>
          {renderCloud(14, 11, 0.72, backCloudId)}
          {renderCloud(4, 15, 0.92, cloudId)}
        </>
      )}

      {resolved === "partly-cloudy" && (
        <>
          {renderSun(17.5, 19.5, 9.8)}
          {renderCloud(6.5, 16, 0.88)}
        </>
      )}

      {resolved === "partly-cloudy-night" && (
        <>
          {renderCrescent(17.5, 17.5, 0.72, -10)}
          {renderCloud(6.5, 16, 0.88)}
        </>
      )}

      {resolved === "rain-showers-day" && (
        <>
          {renderSun(17, 17, 9.4)}
          {renderCloud(6.5, 13.5, 0.86)}
          {renderDrop(18.5, 31.5, 0.82)}
          {renderDrop(29.5, 36.5, 0.88)}
        </>
      )}

      {resolved === "rain" && (
        <>
          {renderCloud(5, 10, 0.92)}
          {renderDrop(14, 37, 0.86)}
          {renderDrop(24, 39.5, 0.86)}
          {renderDrop(33.5, 36.5, 0.86)}
        </>
      )}

      {resolved === "thunderstorms" && (
        <>
          {renderCloud(14, 9.5, 0.72, backCloudId)}
          {renderCloud(4.5, 13, 0.88, cloudId)}
          {renderBolt(23.5, 33.5, 1.04)}
        </>
      )}

      {resolved === "rain-snow" && (
        <>
          {renderCloud(5, 10.5, 0.9)}
          {renderDrop(17.5, 36, 0.86)}
          {renderSnowflake(30, 36, 1)}
        </>
      )}

      {resolved === "snow" && (
        <>
          {renderCloud(5, 10.5, 0.9)}
          {renderSnowflake(18, 37, 1)}
          {renderSnowflake(30, 31.5, 0.95)}
        </>
      )}

      {resolved === "fog" && (
        <g filter={`url(#${shadowId})`}>
          <path
            d="M12.5 34.5H35.5C40.4 34.5 44 30.8 44 26.1C44 21.9 40.8 18.5 36.7 18C34.8 13.8 30.5 11 25.5 11C19.1 11 13.9 15.7 13.1 21.8C8 22.1 4 26.1 4 31C4 33 7.8 34.5 12.5 34.5Z"
            fill={`url(#${fogId})`}
          />
          <path
            d="M6.5 28.5C15 27.5 23 24.5 35 26.8C39 27.5 42 29.5 42.5 31.2C40.5 33.2 37.8 34.5 34.5 34.5H12.5C8.5 34.5 5.4 32.8 4.4 30.5L6.5 28.5Z"
            fill="#FFFFFF"
            fillOpacity="0.32"
          />
        </g>
      )}

      {resolved === "partly-sunny-showers-day" && (
        <>
          {renderSun(24.5, 17, 9.8)}
          {renderCloud(6.5, 16, 0.88)}
          {renderDrop(24, 37, 0.9)}
        </>
      )}

      {resolved === "mostly-cloudy-showers-day" && (
        <>
          {renderSun(17.5, 16, 9)}
          {renderCloud(16, 12.5, 0.65, backCloudId)}
          {renderCloud(5.5, 15.5, 0.85, cloudId)}
          {renderDrop(18, 34, 0.78)}
          {renderDrop(28.5, 38, 0.8)}
        </>
      )}

      {resolved === "mostly-cloudy-tstorms-day" && (
        <>
          {renderSun(16.5, 16, 9.2)}
          {renderCloud(16, 12.5, 0.65, backCloudId)}
          {renderCloud(5.5, 15, 0.86, cloudId)}
          {renderBolt(23.5, 34, 0.96)}
        </>
      )}

      {resolved === "frigid" && renderThermometer(24, 24, 1.32)}

      {resolved === "freezing" && (
        <>
          <g filter={`url(#${shadowId})`}>
            <polygon points="8,14 14,14 11,30" fill={`url(#${iceDarkId})`} />
            <polygon points="14,14 20,14 17,27" fill={`url(#${iceLightId})`} />
            <polygon points="20,14 25,14 22.5,24" fill={`url(#${iceDarkId})`} />
          </g>
          {renderThermometer(31.5, 24, 1.24)}
        </>
      )}

      {resolved === "hazy-day" && (
        <>
          {renderSun(24, 22.5, 13.2)}
          {renderHazeWisps()}
        </>
      )}

      {resolved === "showers" && (
        <>
          {renderCloud(5, 11.5, 0.92)}
          {renderDrop(19, 34, 0.86)}
          {renderDrop(31, 37, 0.86)}
        </>
      )}

      {resolved === "ice" && (
        <>
          {renderCloud(5, 11, 0.9)}
          {renderIceDiamond(17.5, 34.5, 0.95, 28)}
          {renderIceDiamond(30, 32, 0.95, -6)}
        </>
      )}

      {resolved === "sleet" && (
        <>
          {renderCloud(5, 11.5, 0.92)}
          {renderSleetBall(17, 34, 4.4)}
          {renderSleetBall(31, 31.5, 4.4)}
        </>
      )}

      {resolved === "partly-sunny-tstorms-night" && (
        <>
          {renderCrescent(17.5, 17, 0.72, -10)}
          {renderCloud(6.5, 15, 0.86)}
          {renderBolt(23.5, 34, 0.95)}
        </>
      )}

      {resolved === "mostly-sunny-day" && (
        <>
          {renderSun(22, 23, 13)}
          {renderCloud(21, 24, 0.56)}
        </>
      )}

      {resolved === "intermittent-clouds-day" && (
        <>
          {renderSun(24, 23, 12.2)}
          {renderCloud(5.5, 15, 0.44)}
          {renderCloud(22, 25, 0.54)}
        </>
      )}

      {resolved === "partly-sunny-day" && (
        <>
          {renderSun(24.5, 19, 10.8)}
          {renderCloud(6, 19, 0.9)}
        </>
      )}

      {resolved === "partly-sunny-tstorms-day" && (
        <>
          {renderSun(24, 17.5, 10.2)}
          {renderCloud(6, 16, 0.88)}
          {renderBolt(23.5, 34.5, 0.95)}
        </>
      )}

      {resolved === "mostly-cloudy-flurries-day" && (
        <>
          {renderSun(17.5, 18.5, 9.5)}
          {renderCloud(6.5, 15.5, 0.88)}
          {renderSnowflake(24, 36, 1.05)}
        </>
      )}

      {resolved === "partly-sunny-flurries-day" && (
        <>
          {renderSun(24.5, 18, 10.2)}
          {renderCloud(6, 16.5, 0.88)}
          {renderSnowflake(24, 36.5, 1.05)}
        </>
      )}

      {resolved === "freezing-rain" && (
        <>
          {renderCloud(5, 11.5, 0.9)}
          {renderIceDiamond(17.5, 35, 0.9, 12)}
          {renderDrop(30, 34, 0.86)}
        </>
      )}

      {resolved === "mostly-clear-night" && (
        <>
          {renderCrescent(25.5, 25, 1.02, -8)}
          {renderCloud(6, 14, 0.46)}
        </>
      )}

      {resolved === "partly-clear-night" && (
        <>
          {renderCrescent(23, 22, 0.96, -8)}
          {renderCloud(20.5, 23, 0.58)}
        </>
      )}

      {resolved === "intermittent-clouds-night" && (
        <>
          {renderCrescent(24.5, 23, 0.92, -8)}
          {renderCloud(5.5, 14.5, 0.44)}
          {renderCloud(21.5, 24.5, 0.54)}
        </>
      )}

      {resolved === "hazy-night" && (
        <>
          {renderCrescent(24, 23, 1.02, -8)}
          {renderHazeWisps()}
        </>
      )}

      {resolved === "partly-sunny-showers-night" && (
        <>
          {renderCrescent(22.5, 21, 0.9, -8)}
          {renderCloud(20, 23.5, 0.58)}
          {renderDrop(31.5, 36.5, 0.72)}
        </>
      )}

      {resolved === "mostly-cloudy-tstorms-night" && (
        <>
          {renderCrescent(22, 20.5, 0.9, -8)}
          {renderCloud(20.5, 22.5, 0.55)}
          {renderBolt(31.5, 35.5, 0.72)}
        </>
      )}

      {resolved === "wind" && (
        <g filter={`url(#${shadowId})`}>
          <path
            d="M7 18.5H29C32.8 18.5 35.6 15.9 35.6 12.7C35.6 9.8 33.2 7.6 30.3 7.6C27.8 7.6 25.9 9.2 25.6 11.4"
            stroke={`url(#${windId})`}
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M5 25H35.8C39.6 25 42.4 27.7 42.4 31C42.4 34.3 39.7 36.8 36.4 36.8C33.6 36.8 31.5 34.9 31.2 32.5"
            stroke={`url(#${windId})`}
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M10.5 31.8H24.2C26.7 31.8 28.5 33.5 28.5 35.7C28.5 37.8 26.8 39.4 24.7 39.4"
            stroke={`url(#${windSoftId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {resolved === "cold" && (
        <>
          <circle cx="23.5" cy="24" r="18" fill={`url(#${coldAuraId})`} />
          {renderSnowflake(13, 18.5, 0.95)}
          {renderSnowflake(15.5, 31.5, 0.75)}
          {renderThermometer(30, 24, 1.26)}
        </>
      )}

      {resolved === "drizzle" && (
        <>
          {renderCloud(5, 10.5, 0.92)}
          {[
            { x: 16, y: 31.5 },
            { x: 25, y: 31.5 },
            { x: 13.5, y: 39.5 },
            { x: 22.5, y: 39.5 },
            { x: 31.5, y: 39.5 },
          ].map((pt, idx) => (
            <g
              key={idx}
              transform={`translate(${pt.x}, ${pt.y}) rotate(14) scale(0.56)`}
              filter={`url(#${shadowId})`}
            >
              <path
                d="M0 -6.2C0 -6.2 4.6 -0.2 4.6 2.8C4.6 5.4 2.55 7.4 0 7.4C-2.55 7.4 -4.6 5.4 -4.6 2.8C-4.6 -0.2 0 -6.2 0 -6.2Z"
                fill={`url(#${dropId})`}
              />
              <ellipse cx="-1.3" cy="2.1" rx="0.9" ry="1.8" fill="#E0F2FE" fillOpacity="0.72" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
};
