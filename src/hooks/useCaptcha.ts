import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { LoginController } from "../controllers/login.controller";
import { ApiStatus } from "../api";
import { getGlobalToastConfig } from "../configs/toasts.config";

interface IUseCaptchaOptions {
  autoLoad?: boolean;
}

export default function useCaptcha({ autoLoad = true }: IUseCaptchaOptions = {}) {
  const [captchaId, setCaptchaId] = useState<number>(0);
  const [captchaBlobUri, setCaptchaBlobUri] = useState<string>("");
  const [captchaInput, setCaptchaInput] = useState<string>("");
  const [isCaptchaLoading, setIsCaptchaLoading] = useState<boolean>(false);
  const [isCaptchaAudioLoading, setIsCaptchaAudioLoading] = useState<boolean>(false);
  const [isCaptchaValidating, setIsCaptchaValidating] = useState<boolean>(false);
  const [isCaptchaValidated, setIsCaptchaValidated] = useState<boolean>(false);

  const loadCaptcha = useCallback(async (): Promise<void> => {
    setIsCaptchaLoading(true);
    setIsCaptchaValidated(false);
    setCaptchaInput("");

    const controller = new LoginController();
    const response = await controller.makeGetCaptchaReq("captcha");

    if (response.status !== ApiStatus.SUCCESS) {
      toast.error(response.message, getGlobalToastConfig());
      setIsCaptchaLoading(false);
      return;
    }

    setCaptchaId(response.data.captchaId);
  }, []);

  const loadCaptchaImage = useCallback(async (): Promise<void> => {
    if (!captchaId) return;
    const controller = new LoginController();
    const response = await controller.makeGetCaptchaImgReq(captchaId);

    if (!(response instanceof Blob)) {
      toast.error(response.message, getGlobalToastConfig());
      setIsCaptchaLoading(false);
      return;
    }

    setCaptchaBlobUri(URL.createObjectURL(response));
    setIsCaptchaLoading(false);
  }, [captchaId]);

  useEffect(() => {
    if (!autoLoad) return;
    loadCaptcha();
  }, [autoLoad, loadCaptcha]);

  useEffect(() => {
    if (!autoLoad) return;
    const captchaTimeout = Number(import.meta.env.VITE_CAPTCHA_TIMEOUT) || 1;
    const timeout = captchaTimeout * 60 * 1000;

    const intervalId = setInterval(() => {
      loadCaptcha();
    }, timeout);

    return () => {
      clearInterval(intervalId);
    };
  }, [autoLoad, loadCaptcha]);

  useEffect(() => {
    if (captchaId) {
      loadCaptchaImage();
    }
  }, [captchaId, loadCaptchaImage]);

  const handleRefCaptcha = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>): Promise<void> => {
      event.preventDefault();
      setIsCaptchaLoading(true);

      const controller = new LoginController();
      const response = await controller.makeGetRefCaptchaReq("ref-captcha", captchaId);

      if (response.status !== ApiStatus.SUCCESS) {
        setIsCaptchaLoading(false);
        toast.error(response.message, getGlobalToastConfig());
        return;
      }

      await loadCaptchaImage();
    },
    [captchaId, loadCaptchaImage],
  );

  const handleCaptchaAudioBtn = useCallback(async (): Promise<void> => {
    setIsCaptchaAudioLoading(true);

    const controller = new LoginController();
    const response = await controller.makeGetCaptchaAudioReq(captchaId);

    if (!(response instanceof Blob)) {
      setIsCaptchaAudioLoading(false);
      toast.error(response.message, getGlobalToastConfig());
      return;
    }

    const url = URL.createObjectURL(response);
    const audio = new Audio(url);
    await audio.play();
    setIsCaptchaAudioLoading(false);
  }, [captchaId]);

  const handleCaptchaValidateBtn = useCallback(async (): Promise<void> => {
    if (!captchaInput.trim()) {
      toast("Please enter a valid captcha", getGlobalToastConfig());
      return;
    }

    setIsCaptchaValidating(true);

    const controller = new LoginController();
    const response = await controller.makeGetCaptchaValidateReq(captchaId, captchaInput.trim());

    if (response.status !== ApiStatus.SUCCESS) {
      setIsCaptchaValidating(false);
      toast.error(response.message, getGlobalToastConfig());
      return;
    }

    setIsCaptchaValidated(true);
    setIsCaptchaValidating(false);
  }, [captchaId, captchaInput]);

  return {
    captchaId,
    captchaBlobUri,
    captchaInput,
    setCaptchaInput,
    isCaptchaLoading,
    isCaptchaAudioLoading,
    isCaptchaValidating,
    isCaptchaValidated,
    loadCaptcha,
    handleRefCaptcha,
    handleCaptchaAudioBtn,
    handleCaptchaValidateBtn,
  };
}
