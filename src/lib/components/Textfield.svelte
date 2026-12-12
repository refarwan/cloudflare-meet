<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  interface Props {
    type?: "text" | "password" | "email" | "tel" | "number" | "date";
    id?: string;
    name?: string;
    label?: string;
    value?: string | number;
    placeholder?: string;
    min?: string | number;
    max?: string | number;
    step?: string | number;
    isError?: boolean;
    supporting?: string[];
    disabled?: boolean;
    required?: boolean;
    autocomplete?: HTMLInputAttributes["autocomplete"];
    class?: string;
    onfocus?: HTMLInputAttributes["onfocus"];
    oninput?: HTMLInputAttributes["oninput"];
    onkeydown?: HTMLInputAttributes["onkeydown"];
    onchange?: HTMLInputAttributes["onchange"];
  }

  let {
    type = "text",
    id,
    name,
    label,
    value = $bindable(""),
    placeholder,
    min,
    max,
    step,
    isError = false,
    supporting = [],
    disabled = false,
    required = false,
    autocomplete,
    class: className = "",
    onfocus,
    oninput,
    onkeydown,
    onchange
  }: Props = $props();
</script>

<div data-is-error={isError} class={["group flex flex-col gap-1.5", className]}>
  {#if label}
    <label for={id} class="block text-xs font-semibold text-gray-700">
      {label}
      {#if required}
        <span class="text-red-500">*</span>
      {/if}
    </label>
  {/if}

  <input
    {id}
    {name}
    {type}
    {placeholder}
    {min}
    {max}
    {step}
    {disabled}
    {required}
    {autocomplete}
    {onfocus}
    {oninput}
    {onkeydown}
    {onchange}
    bind:value
    aria-invalid={isError}
    class="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm leading-relaxed text-gray-900 transition-all group-data-[is-error=true]:border-red-600 placeholder:text-gray-400 focus:border-theme-500 focus:ring-1 focus:ring-theme-500 focus:outline-none group-data-[is-error=true]:focus:border-red-600 group-data-[is-error=true]:focus:ring-red-600 disabled:cursor-not-allowed disabled:bg-gray-50"
  />

  {#if supporting.length > 0}
    <div class="space-y-0.5 px-1">
      {#each supporting as item (item)}
        <p class="text-xs text-gray-500 group-data-[is-error=true]:text-red-600">
          {item}
        </p>
      {/each}
    </div>
  {/if}
</div>
