"use client";

import { LoaderCircleIcon } from "lucide-react";
import {
  type CSSProperties,
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useWechatQrState } from "@/core/channels/hooks";
import type {
  ChannelProvider,
  ChannelRuntimeConfigValues,
} from "@/core/channels/types";
import { buildWechatQrImageSrc } from "@/core/channels/wechat-qr";
import { useI18n } from "@/core/i18n/hooks";

type ChannelRuntimeConfigDialogProps = {
  provider: ChannelProvider | null;
  open: boolean;
  submitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    provider: ChannelProvider,
    values: ChannelRuntimeConfigValues,
  ) => void;
};

type SecretInputStyle = CSSProperties & {
  WebkitTextSecurity?: "disc";
};

const SECRET_INPUT_STYLE: SecretInputStyle = {
  WebkitTextSecurity: "disc",
};

export function ChannelRuntimeConfigDialog({
  provider,
  open,
  submitting,
  onOpenChange,
  onSubmit,
}: ChannelRuntimeConfigDialogProps) {
  const { t } = useI18n();
  const [values, setValues] = useState<ChannelRuntimeConfigValues>({});
  const fields = useMemo(
    () => provider?.credential_fields ?? [],
    [provider?.credential_fields],
  );
  const isWechatProvider = provider?.provider === "wechat";
  const credentialValues = useMemo<ChannelRuntimeConfigValues>(
    () => provider?.credential_values ?? {},
    [provider?.credential_values],
  );
  const {
    data: wechatQrState,
    isLoading: isWechatQrLoading,
    error: wechatQrError,
  } = useWechatQrState(open && isWechatProvider);
  const [wechatQrImageSrc, setWechatQrImageSrc] = useState<string | null>(null);
  const [wechatQrImageError, setWechatQrImageError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!open || !provider) {
      setValues({});
      return;
    }
    setValues(
      Object.fromEntries(
        fields.map((field) => [field.name, credentialValues[field.name] ?? ""]),
      ) as ChannelRuntimeConfigValues,
    );
  }, [credentialValues, fields, open, provider]);

  useEffect(() => {
    let cancelled = false;

    async function resolveQrImage() {
      const source = wechatQrState?.qrcode_img_content;
      if (!source) {
        setWechatQrImageSrc(null);
        setWechatQrImageError(null);
        return;
      }

      try {
        const imageSrc = await buildWechatQrImageSrc(source);
        if (!cancelled) {
          setWechatQrImageSrc(imageSrc);
          setWechatQrImageError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setWechatQrImageSrc(null);
          setWechatQrImageError(
            error instanceof Error
              ? error.message
              : t.channels.wechatQrUnavailable,
          );
        }
      }
    }

    void resolveQrImage();
    return () => {
      cancelled = true;
    };
  }, [t.channels.wechatQrUnavailable, wechatQrState?.qrcode_img_content]);

  if (!provider) {
    return null;
  }

  const isEditing = provider.configured;
  const wechatQrStatusMessage = (() => {
    switch (wechatQrState?.status) {
      case "pending":
        return t.channels.wechatQrPending;
      case "confirmed":
        return t.channels.wechatQrConfirmed;
      case "expired":
      case "canceled":
      case "cancelled":
      case "invalid":
      case "failed":
        return t.channels.wechatQrExpired;
      case "timeout":
        return t.channels.wechatQrTimeout;
      case "disabled":
        return t.channels.wechatQrDisabled;
      default:
        return t.channels.wechatQrNoCode;
    }
  })();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(provider, values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {isEditing
                ? t.channels.setupEditTitle(provider.display_name)
                : t.channels.setupTitle(provider.display_name)}
            </DialogTitle>
            <DialogDescription>{t.channels.setupDescription}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {isWechatProvider ? (
              <div className="space-y-3 rounded-lg border p-3">
                <div className="space-y-1">
                  <div className="text-sm font-medium">
                    {t.channels.wechatQrTitle}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {t.channels.wechatQrDescription}
                  </p>
                </div>
                <div className="flex flex-col items-center gap-3 rounded-md bg-black/5 p-3">
                  {isWechatQrLoading ? (
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                      <LoaderCircleIcon className="size-4 animate-spin" />
                      <span>{t.channels.wechatQrLoading}</span>
                    </div>
                  ) : wechatQrImageSrc ? (
                    <img
                      src={wechatQrImageSrc}
                      alt={t.channels.wechatQrAlt}
                      className="h-56 w-56 rounded-md bg-white object-contain p-2 shadow-sm"
                    />
                  ) : (
                    <div className="text-muted-foreground text-center text-sm">
                      {wechatQrStatusMessage}
                    </div>
                  )}
                  <div className="text-center text-xs">
                    <p className="font-medium">{wechatQrStatusMessage}</p>
                    {wechatQrError || wechatQrImageError ? (
                      <p className="text-destructive mt-1">
                        {wechatQrImageError ??
                          (wechatQrError instanceof Error
                          ? wechatQrError.message
                          : t.channels.wechatQrUnavailable)}
                      </p>
                    ) : null}
                    {wechatQrState?.qrcode && !wechatQrImageSrc ? (
                      <code className="mt-2 block break-all rounded bg-black/5 px-2 py-1 text-[11px]">
                        {wechatQrState.qrcode}
                      </code>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
            {fields.map((field) => {
              const inputId = `channel-${provider.provider}-${field.name}`;
              const isSecretField = field.type === "password";
              return (
                <div key={field.name} className="space-y-1.5">
                  <label
                    htmlFor={inputId}
                    className="text-sm leading-none font-medium"
                  >
                    {field.label}
                  </label>
                  <Input
                    id={inputId}
                    type="text"
                    value={values[field.name] ?? ""}
                    required={field.required}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore={isSecretField ? "true" : undefined}
                    data-bwignore={isSecretField ? "true" : undefined}
                    data-form-type={isSecretField ? "other" : undefined}
                    data-lpignore={isSecretField ? "true" : undefined}
                    style={isSecretField ? SECRET_INPUT_STYLE : undefined}
                    onChange={(event) => {
                      setValues((current) => ({
                        ...current,
                        [field.name]: event.target.value,
                      }));
                    }}
                  />
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <LoaderCircleIcon className="animate-spin" />
              ) : null}
              {isEditing ? t.channels.saveChanges : t.channels.saveAndConnect}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
