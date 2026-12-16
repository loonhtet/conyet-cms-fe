"use client";

import * as React from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import { authControlClass } from "./auth-field";
import { cn } from "cn";

type PasswordFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  showToggleLabel?: string;
  hideToggleLabel?: string;
};

export function PasswordField({
  className,
  showToggleLabel = "Show password",
  hideToggleLabel = "Hide password",
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <InputGroup className={cn(authControlClass, "px-0", className)}>
      <InputGroupInput
        {...props}
        type={visible ? "text" : "password"}
        // Match the plain Input + authControlClass: same height, padding and type scale.
        className="h-full px-3.5 text-sm"
      />
      <InputGroupAddon align="inline-end" className="pr-2.5">
        <InputGroupButton
          size="icon-sm"
          aria-label={visible ? hideToggleLabel : showToggleLabel}
          onClick={() => setVisible((v) => !v)}
          className="text-muted-foreground"
        >
          {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
