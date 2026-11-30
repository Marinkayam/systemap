// Stand-in for next/font: returns class names that do nothing.
const font = () => ({ className: "", variable: "", style: {} });
export default new Proxy({}, { get: () => font });
export const Inter = font;
