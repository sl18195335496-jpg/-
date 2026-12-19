import React, { useState } from 'react';
import { Mountain } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  imgClassName?: string;
  captionClassName?: string;
  showCaption?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  caption,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  captionClassName = 'text-xs text-current/60 mt-2',
  showCaption = true,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={className}>
      <div className="relative overflow-hidden w-full h-full">
        {failed ? (
          <div className="w-full h-full min-h-[180px] flex flex-col items-center justify-center bg-gradient-to-br from-[#132B33] via-[#0B1C24] to-[#1A1612] text-[#F3EDE2]/75 px-4 text-center">
            <Mountain className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
            <span className="text-sm font-display">{alt}</span>
            {caption && <span className="text-xs opacity-60 mt-1">{caption}</span>}
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={imgClassName}
          />
        )}
      </div>
      {showCaption && caption && !failed && (
        <figcaption className={captionClassName}>{caption}</figcaption>
      )}
    </figure>
  );
};
