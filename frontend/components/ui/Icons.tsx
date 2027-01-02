import React from 'react';
import Svg, { Path, type SvgProps } from 'react-native-svg';
import ArrowLeftIcon from '@/assets/icons/arrow-left.svg';
import CalendarIcon from '@/assets/icons/calendar.svg';
import CameraIcon from '@/assets/icons/camera.svg';
import ChevronRightIcon from '@/assets/icons/chevron-right.svg';
import CloseIcon from '@/assets/icons/close.svg';
import CogIcon from '@/assets/icons/cog.svg';
import DoorIcon from '@/assets/icons/door.svg';
import FileIcon from '@/assets/icons/file.svg';
import HeartIcon from '@/assets/icons/heart.svg';
import HomeIcon from '@/assets/icons/home.svg';
import PencilIcon from '@/assets/icons/pencil.svg';
import PictureIcon from '@/assets/icons/picture.svg';
import PlusIcon from '@/assets/icons/plus.svg';
import ShareIcon from '@/assets/icons/share.svg';
import TrashIcon from '@/assets/icons/trash.svg';
import UserIcon from '@/assets/icons/user.svg';
import UsersIcon from '@/assets/icons/users.svg';

type DrawnIconProps = { size: number; color: string };

function CommentIcon({ size, color }: DrawnIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The heart used once someone has hearted a photo. */
function HeartFilledIcon({ size, color }: DrawnIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 21C7 17 2.5 13.3 2.5 8.8 2.5 5.7 4.9 3.5 7.7 3.5c1.8 0 3.3.9 4.3 2.4 1-1.5 2.5-2.4 4.3-2.4 2.8 0 5.2 2.2 5.2 5.3C21.5 13.3 17 17 12 21Z"
        fill={color}
      />
    </Svg>
  );
}

const files = {
  'arrow-left': ArrowLeftIcon,
  calendar: CalendarIcon,
  camera: CameraIcon,
  'chevron-right': ChevronRightIcon,
  close: CloseIcon,
  cog: CogIcon,
  door: DoorIcon,
  file: FileIcon,
  heart: HeartIcon,
  home: HomeIcon,
  pencil: PencilIcon,
  picture: PictureIcon,
  plus: PlusIcon,
  share: ShareIcon,
  trash: TrashIcon,
  user: UserIcon,
  users: UsersIcon,
} satisfies Record<string, React.FC<SvgProps>>;

export type IconName = keyof typeof files | 'comment' | 'heart-filled';

type IconProps = { name: IconName; size?: number; color: string };

/** Decorative. Name the button or row around it, not the icon. */
export function Icon({ name, size = 20, color }: IconProps) {
  if (name === 'comment') return <CommentIcon size={size} color={color} />;
  if (name === 'heart-filled') return <HeartFilledIcon size={size} color={color} />;
  const File = files[name];
  return <File width={size} height={size} fill={color} />;
}
