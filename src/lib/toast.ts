import { Toast } from "@base-ui/react/toast";

// Shared by the renderer and API client so requests update their original toast.
export const toast = Toast.createToastManager();
