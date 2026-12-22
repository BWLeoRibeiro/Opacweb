const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

interface SubmitWeb3FormOptions {
  accessKey?: string;
  fallbackErrorMessage: string;
  fetchImpl?: typeof fetch;
}

export async function submitWeb3Form(
  formData: FormData,
  {
    accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY,
    fallbackErrorMessage,
    fetchImpl = fetch,
  }: SubmitWeb3FormOptions
): Promise<void> {
  const trimmedKey = accessKey?.trim();
  if (!trimmedKey) {
    throw new Error("Form service is currently unavailable. Please try again later.");
  }

  formData.set("access_key", trimmedKey);

  const response = await fetchImpl(WEB3FORMS_ENDPOINT, {
    method: "POST",
    headers: {
      Accept: "application/json",
    },
    body: formData,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error(
      response.ok
        ? fallbackErrorMessage
        : `${fallbackErrorMessage} (status ${response.status}). Please try again later.`
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error(fallbackErrorMessage);
  }

  if (
    typeof result === "object" &&
    result !== null &&
    "success" in result &&
    result.success === true &&
    response.ok
  ) {
    return;
  }

  const message =
    typeof result === "object" &&
    result !== null &&
    "message" in result &&
    typeof result.message === "string" &&
    result.message.trim().length > 0
      ? result.message.trim()
      : fallbackErrorMessage;

  throw new Error(message);
}
