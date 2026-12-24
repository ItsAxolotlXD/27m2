import React, { useState } from "react";
import { SpinningRing } from "../components/SpinningRing";

export const Photopea: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#3E3E3E] select-none">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#f3f3f3] dark:bg-[#202020] text-[#111827] dark:text-white space-y-3">
          <SpinningRing size={52} strokeWidth={5} />
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
            Loading Photopea Editor...
          </p>
        </div>
      )}

      <iframe
        src="https://www.photopea.com/"
        title="Photopea Online Photo Editor"
        className="w-full h-full border-0 block"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; cross-origin-isolated; camera; microphone"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
};
