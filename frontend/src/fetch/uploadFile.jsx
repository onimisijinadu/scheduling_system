import {
  useCallback,
  useState,
} from 'react';

export const uploadFile = (url) => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const postFile = useCallback(
    async (keyOrPayload, maybePayload) => {
      setIsLoading(true);
      setError(null);

      try {
        // Support both postData("key", body) and postData(body)
        const hasTwoArgs = maybePayload !== undefined;
        const wrapperKey = hasTwoArgs ? keyOrPayload : null;
        const bodyInput = hasTwoArgs ? maybePayload : keyOrPayload;

        const isFormData = bodyInput instanceof FormData;
        const token = localStorage.getItem("token");
        const validToken =
          token && token !== "undefined" && token !== "null" ? token : null;

        const headers = {
          ...(validToken ? { Authorization: `Bearer ${validToken}` } : {}),
          ...(!isFormData ? { "Content-Type": "application/json" } : {}),
        };

        const body = isFormData
          ? bodyInput
          : JSON.stringify(
              wrapperKey ? { [wrapperKey]: bodyInput } : bodyInput,
            );

        const response = await fetch(url, {
          method: "POST",
          headers,
          credentials: "include",
          body,
        });

        const text = await response.text();
        const result = text ? JSON.parse(text) : null;

        if (!response.ok) {
          const message =
            result?.message ||
            result?.error?.message ||
            `Request failed (${response.status})`;
          setError(message);
          throw new Error(message);
        }

        setData(result);
        return result;
      } catch (err) {
        const message = err?.message || "Something went wrong";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [url],
  );

  return { postFile, data, isLoading, error };
};
