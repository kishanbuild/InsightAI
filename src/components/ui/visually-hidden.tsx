import React from "react";

const visuallyHiddenStyle: React.CSSProperties = {
  border: "0",
  clip: "rect(0 0 0 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: "0",
  position: "absolute",
  width: "1px",
  whiteSpace: "nowrap",
};

const VisuallyHidden: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={visuallyHiddenStyle}>{children}</span>
);

export default VisuallyHidden;
