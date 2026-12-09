import React from "react";
import { Composition } from "remotion";
import { SevesoShort, SEVESO_FRAMES } from "./videos/seveso/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="SevesoShort" component={SevesoShort} durationInFrames={SEVESO_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
