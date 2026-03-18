import React, { useEffect, useState } from 'react';
import { Image, ImageBackground } from 'react-native';

const FALLBACK_URI = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80';

function useImageSource(uri) {
  const [resolvedUri, setResolvedUri] = useState(uri || FALLBACK_URI);

  useEffect(() => {
    setResolvedUri(uri || FALLBACK_URI);
  }, [uri]);

  const handleError = () => {
    if (resolvedUri !== FALLBACK_URI) {
      setResolvedUri(FALLBACK_URI);
    }
  };

  return { resolvedUri, handleError };
}

export function RemoteImage({ uri, ...props }) {
  const { resolvedUri, handleError } = useImageSource(uri);

  return (
    <Image
      {...props}
      source={{ uri: resolvedUri }}
      onError={handleError}
    />
  );
}

export function RemoteImageBackground({ uri, children, ...props }) {
  const { resolvedUri, handleError } = useImageSource(uri);

  return (
    <ImageBackground
      {...props}
      source={{ uri: resolvedUri }}
      onError={handleError}
    >
      {children}
    </ImageBackground>
  );
}
