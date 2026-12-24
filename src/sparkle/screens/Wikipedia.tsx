import React, { useState } from "react";
import { SpinningRing } from "../components/SpinningRing";

export const Wikipedia: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className="relative w-full h-full overflow-hidden bg-white select-none">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#f3f3f3] dark:bg-[#202020] text-[#111827] dark:text-white space-y-3">
          <SpinningRing size={52} strokeWidth={5} />
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
            Loading Wikipedia tiếng Việt...
          </p>
        </div>
      )}

      <iframe
        src="https://vi.wikipedia.org/wiki/Trang_Ch%C3%ADnh"
        title="Wikipedia tiếng Việt"
        className="w-full h-full border-0 block"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
};
