import { Control, Controller, FieldValues, Path } from "react-hook-form";
import { Input, InputProps } from "@/components/ui/Input";

type Props<T extends FieldValues> = Omit<InputProps, "value" | "onChangeText" | "onBlur" | "error"> & {
  control: Control<T>;
  name: Path<T>;
  error?: string;
};

export function FormInput<T extends FieldValues>({ control, name, error, ...rest }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Input {...rest} value={String(field.value ?? "")} onChangeText={field.onChange} onBlur={field.onBlur} error={error} />
      )}
    />
  );
}
