"use client";

export function QrCode({ value, size = 176 }: { value: string; size?: number }) {
  const encoded = encodeURIComponent(value);
  const src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&margin=2`;
  return (
    <img
      src={src}
      alt="QR Code"
      width={size}
      height={size}
      style={{
        display: "block",
        borderRadius: 10,
        boxShadow: "0 0 15px rgba(0,0,0,0.2)",
      }}
    />
  );
}
