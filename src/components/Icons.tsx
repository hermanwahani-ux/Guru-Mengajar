import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export const LogoBarsIcon: React.FC<IconProps> = ({ className = '', size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="23" width="8" height="13" rx="2.5" fill="#7B96C8" />
    <rect x="4" y="23" width="8" height="4" rx="2" fill="#9BB3DF" />
    <rect x="13.5" y="17" width="8" height="19" rx="2.5" fill="#C78BA5" />
    <rect x="13.5" y="17" width="8" height="4" rx="2" fill="#E0AFC4" />
    <rect x="23" y="11" width="8" height="25" rx="2.5" fill="#6DB39A" />
    <rect x="23" y="11" width="8" height="4" rx="2" fill="#92CEB8" />
    <rect x="31.5" y="5" width="5.5" height="31" rx="2" fill="#DDB45A" />
    <rect x="31.5" y="5" width="5.5" height="4" rx="1.5" fill="#F0CF7E" />
  </svg>
);

export const House3DIcon: React.FC<IconProps> = ({ className = '', size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M8 22L24 10L40 22V39C40 40.66 38.66 42 37 42H11C9.34 42 8 40.66 8 39V22Z" fill="#F3EFFA" />
    <path d="M24 10L40 22V39C40 40.66 38.66 42 37 42H24V10Z" fill="#DDD2EE" />
    <path d="M5 23L24 8L43 23L39.5 26.5L24 14.5L8.5 26.5L5 23Z" fill="#5A39B0" />
    <path d="M24 8L43 23L39.5 26.5L24 14.5V8Z" fill="#3F2483" />
    <rect x="20" y="28" width="8" height="14" rx="2" fill="#6E4CC4" />
    <rect x="13" y="26" width="5" height="5" rx="1.2" fill="#DDB45A" />
    <rect x="30" y="26" width="5" height="5" rx="1.2" fill="#7B96C8" />
  </svg>
);

export const Students3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="14" cy="14" r="6" fill="#F0C5A2" />
    <path d="M7 13C7 9.5 10 7 14 7C18 7 20 9.5 20 13H7Z" fill="#3F2483" />
    <path d="M6 34C6 26.5 9.5 23 14 23C18.5 23 22 26.5 22 34H6Z" fill="#5D7FC2" />
    <circle cx="26" cy="15" r="5.5" fill="#E6B28D" />
    <path d="M20.5 14C20.5 10.5 23 8.5 26 8.5C29 8.5 31.5 10.5 31.5 14H20.5Z" fill="#C78BA5" />
    <path d="M18 34C18 27.5 21.5 24 26 24C30.5 24 34 27.5 34 34H18Z" fill="#6DB39A" />
  </svg>
);

export const Calendar3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="9" width="30" height="26" rx="5" fill="#FFFFFF" stroke="#D5C9EA" strokeWidth="1.5" />
    <path d="M5 14C5 11.24 7.24 9 10 9H30C32.76 9 35 11.24 35 14V17H5V14Z" fill="#C78BA5" />
    <rect x="11" y="5" width="4" height="7" rx="2" fill="#482B91" />
    <rect x="25" y="5" width="4" height="7" rx="2" fill="#482B91" />
    <rect x="10" y="21" width="5" height="4" rx="1" fill="#7B96C8" />
    <rect x="17.5" y="21" width="5" height="4" rx="1" fill="#DDB45A" />
    <rect x="25" y="21" width="5" height="4" rx="1" fill="#6DB39A" />
    <rect x="10" y="27.5" width="5" height="4" rx="1" fill="#E3D9F3" />
    <rect x="17.5" y="27.5" width="5" height="4" rx="1" fill="#8668B8" />
  </svg>
);

export const EffectiveWeek3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="21" width="9" height="13" rx="2.5" fill="#90CEB7" />
    <rect x="15.5" y="14" width="9" height="20" rx="2.5" fill="#6DB39A" />
    <rect x="26" y="8" width="9" height="26" rx="2.5" fill="#4E967D" />
    <path d="M7 18L18 11L29 6" stroke="#DDB45A" strokeWidth="3" strokeLinecap="round" />
    <circle cx="29" cy="6" r="3" fill="#DDB45A" />
  </svg>
);

export const Books3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <path d="M7 25L22 20L34 25L19 31L7 25Z" fill="#DDB45A" />
    <path d="M7 25V30L19 35.5V31L7 25Z" fill="#BA903D" />
    <path d="M34 25V30L19 35.5V31L34 25Z" fill="#F2E4C2" />
    <path d="M7 18L22 13L34 18L19 24L7 18Z" fill="#C78BA5" />
    <path d="M7 18V23L19 28.5V24L7 18Z" fill="#9D627E" />
    <path d="M34 18V23L19 28.5V24L34 18Z" fill="#F5E6ED" />
    <path d="M7 11L22 6L34 11L19 17L7 11Z" fill="#5D3BA8" />
    <path d="M7 11V16L19 21.5V17L7 11Z" fill="#43278B" />
    <path d="M34 11V16L19 21.5V17L34 11Z" fill="#E8E1F6" />
  </svg>
);

export const AtpFlag3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <path d="M5 33L16 16L23 25L30 13L36 33H5Z" fill="#6F8EC9" />
    <path d="M16 16L23 25L19 33H5L16 16Z" fill="#4B68A1" />
    <rect x="29" y="6" width="2.5" height="10" rx="1" fill="#3F2483" />
    <path d="M31.5 6.5L38 9.5L31.5 12.5V6.5Z" fill="#C78BA5" />
  </svg>
);

export const Target3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="20" cy="21" r="14" fill="#C75A6E" />
    <circle cx="20" cy="21" r="10" fill="#FFFFFF" />
    <circle cx="20" cy="21" r="6.5" fill="#C75A6E" />
    <circle cx="20" cy="21" r="3" fill="#DDB45A" />
    <path d="M21 20L32 9" stroke="#3F2483" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M28 9H32V13" stroke="#3F2483" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Doc3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="9" y="5" width="22" height="30" rx="4" fill="#FFFFFF" stroke="#C5B6E0" strokeWidth="1.5" />
    <rect x="13" y="11" width="14" height="3" rx="1.5" fill="#5B39AE" />
    <rect x="13" y="17" width="14" height="2.2" rx="1" fill="#A99BCC" />
    <rect x="13" y="22" width="11" height="2.2" rx="1" fill="#C9BFE3" />
    <rect x="13" y="27" width="14" height="2.2" rx="1" fill="#C9BFE3" />
    <circle cx="29" cy="29" r="5" fill="#6DB39A" />
    <path d="M27 29L28.5 30.5L31.5 27.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Journal3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="8" y="6" width="24" height="28" rx="4" fill="#6DB39A" />
    <rect x="12" y="6" width="20" height="28" rx="3" fill="#FFFFFF" stroke="#B7D9CC" strokeWidth="1.2" />
    <rect x="16" y="12" width="11" height="2.5" rx="1" fill="#4E967D" />
    <rect x="16" y="18" width="11" height="2" rx="1" fill="#C9BFE3" />
    <rect x="16" y="23" width="8" height="2" rx="1" fill="#C9BFE3" />
    <path d="M25 27L33 19L35.5 21.5L27.5 29.5L24 30.5L25 27Z" fill="#DDB45A" />
  </svg>
);

export const QuizSearch3DIcon: React.FC<IconProps> = ({ className = '', size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="8" y="6" width="26" height="34" rx="4" fill="#FFFFFF" stroke="#CFC5E8" strokeWidth="1.8" />
    <circle cx="15" cy="14" r="2.2" fill="#6DB39A" />
    <rect x="20" y="12.5" width="9" height="3" rx="1.5" fill="#D4C9EB" />
    <circle cx="15" cy="22" r="2.2" fill="#C78BA5" />
    <rect x="20" y="20.5" width="9" height="3" rx="1.5" fill="#D4C9EB" />
    <circle cx="15" cy="30" r="2.2" fill="#7B96C8" />
    <rect x="20" y="28.5" width="9" height="3" rx="1.5" fill="#D4C9EB" />
    <circle cx="30" cy="26" r="8.5" fill="#EDE7F7" fillOpacity="0.82" stroke="#4F319E" strokeWidth="3.2" />
    <path d="M36.5 32.5L42.5 38.5" stroke="#B6804B" strokeWidth="4.2" strokeLinecap="round" />
  </svg>
);

export const Grades3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="8" width="26" height="27" rx="4" fill="#FFFFFF" stroke="#D5C9EA" strokeWidth="1.5" />
    <rect x="14" y="4" width="12" height="7" rx="2.5" fill="#DDB45A" />
    <rect x="12" y="16" width="5" height="5" rx="1.2" fill="#6DB39A" />
    <rect x="20" y="17" width="8" height="2.6" rx="1.3" fill="#B6A8DA" />
    <rect x="12" y="24" width="5" height="5" rx="1.2" fill="#7B96C8" />
    <rect x="20" y="25" width="8" height="2.6" rx="1.3" fill="#B6A8DA" />
  </svg>
);

export const Remedial3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="14" fill="#F2D791" />
    <path d="M20 9.5L23.2 16L30.4 17L25.2 22L26.5 29.1L20 25.7L13.5 29.1L14.8 22L9.6 17L16.8 16L20 9.5Z" fill="#C98A2E" />
  </svg>
);

export const Report3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="10" width="28" height="22" rx="4" fill="#FFFFFF" stroke="#C5B6E0" strokeWidth="1.5" />
    <rect x="10" y="15" width="10" height="3" rx="1.5" fill="#8668B8" />
    <rect x="10" y="21" width="12" height="2.2" rx="1" fill="#CFC5E8" />
    <rect x="10" y="26" width="8" height="2.2" rx="1" fill="#CFC5E8" />
    <circle cx="27" cy="22" r="5" fill="#DDB45A" />
    <path d="M25 26L23.5 34L27 32L30.5 34L29 26H25Z" fill="#C78BA5" />
  </svg>
);

export const Media3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="7" width="32" height="22" rx="4" fill="#482B91" />
    <rect x="7" y="10" width="26" height="16" rx="2.5" fill="#EDE7F7" />
    <polygon points="17,13 26,18 17,23" fill="#6DB39A" />
    <rect x="14" y="30" width="12" height="3.5" rx="1.5" fill="#8668B8" />
    <rect x="10" y="33" width="20" height="2.5" rx="1.2" fill="#482B91" />
  </svg>
);

export const Game3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="11" width="32" height="20" rx="10" fill="#6D4EC2" />
    <rect x="6" y="13" width="28" height="14" rx="7" fill="#886BD6" />
    <rect x="11" y="18.5" width="8" height="3" rx="1.5" fill="#FFFFFF" />
    <rect x="13.5" y="16" width="3" height="8" rx="1.5" fill="#FFFFFF" />
    <circle cx="25" cy="18" r="2.2" fill="#DDB45A" />
    <circle cx="29" cy="22" r="2.2" fill="#6DB39A" />
  </svg>
);

export const Supervisi3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="6" width="26" height="29" rx="4" fill="#FFFFFF" stroke="#C5B6E0" strokeWidth="1.5" />
    <rect x="14" y="3" width="12" height="6" rx="2.5" fill="#6DB39A" />
    <path d="M12 16L15 19L20 13" stroke="#4E967D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="22" y="15" width="7" height="2.6" rx="1.3" fill="#B6A8DA" />
    <path d="M12 24L15 27L20 21" stroke="#4E967D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="22" y="23" width="7" height="2.6" rx="1.3" fill="#B6A8DA" />
  </svg>
);

export const Print3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="11" y="5" width="18" height="10" rx="2" fill="#EDE7F7" stroke="#B6A8DA" strokeWidth="1.5" />
    <rect x="5" y="13" width="30" height="15" rx="4" fill="#7B96C8" />
    <rect x="5" y="13" width="30" height="5" rx="2.5" fill="#9BB3DF" />
    <rect x="11" y="22" width="18" height="13" rx="2" fill="#FFFFFF" stroke="#CFC5E8" strokeWidth="1.5" />
    <rect x="14" y="26" width="12" height="2" rx="1" fill="#8668B8" />
    <rect x="14" y="30" width="9" height="2" rx="1" fill="#C9BFE3" />
  </svg>
);

export const RuleBook3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="5" width="26" height="30" rx="4" fill="#C78BA5" />
    <rect x="11" y="5" width="22" height="30" rx="3" fill="#FFFFFF" stroke="#E0C3D0" strokeWidth="1.4" />
    <rect x="15" y="12" width="13" height="2.8" rx="1.4" fill="#9D627E" />
    <rect x="15" y="18" width="13" height="2" rx="1" fill="#D4C9EB" />
    <rect x="15" y="23" width="10" height="2" rx="1" fill="#D4C9EB" />
    <circle cx="29" cy="29" r="5" fill="#DDB45A" />
  </svg>
);

export const Gear3DIcon: React.FC<IconProps> = ({ className = '', size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="11" fill="#8668B8" stroke="#482B91" strokeWidth="4" strokeDasharray="5 4" />
    <circle cx="20" cy="20" r="8" fill="#A48CD1" />
    <circle cx="20" cy="20" r="4" fill="#F3EFFA" />
  </svg>
);
