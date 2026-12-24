export type SidebarChild = {
  label: string;
  href: string;
};

export type SidebarSection = {
  label: string;
  children: SidebarChild[];
};

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    label: "Content Management",
    children: [
      { label: "FAQs", href: "/faqs" },
      { label: "Terms & Policies", href: "/policies" },
      { label: "Social Media", href: "/social-media" },
    ],
  },
  {
    label: "Product Management",
    children: [
      { label: "Products", href: "/products" },
      { label: "Categories", href: "/categories" },
    ],
  },
  {
    label: "Finance & Transactions",
    children: [
      { label: "Orders", href: "/orders" },
      { label: "Payment Methods", href: "/payment-methods" },
    ],
  },
  {
    label: "VPN Management",
    children: [{ label: "Outline Servers", href: "/vpn-servers" }],
  },
  {
    label: "Account Management",
    children: [
      { label: "Admins", href: "/admins" },
      { label: "Customers", href: "/customers" },
    ],
  },
  {
    label: "System",
    children: [
      { label: "Emails", href: "/emails" },
      { label: "Log", href: "/logs" },
    ],
  },
];
