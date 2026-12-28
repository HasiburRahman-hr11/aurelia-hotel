import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PaymentMethod } from "@/lib/types";

function offsetDate(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 86400000);
  return d.toISOString().slice(0, 10);
}

export interface BookingDraftState {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  roomsCount: number;
  selectedRoomId: string | null;
  selectedRoomSlug: string | null;
  selectedServiceIds: string[];
  paymentMethod: PaymentMethod;
  guest: {
    full_name: string;
    email: string;
    phone: string;
    country: string;
    special_requests: string;
  };
  setDates: (checkIn: string, checkOut: string) => void;
  setGuests: (adults: number, children: number, roomsCount: number) => void;
  selectRoom: (roomId: string, roomSlug: string) => void;
  toggleService: (serviceId: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setGuest: (guest: Partial<BookingDraftState["guest"]>) => void;
  resetDraft: () => void;
}

const initialDraft = () => ({
  checkIn: offsetDate(2),
  checkOut: offsetDate(5),
  adults: 2,
  children: 0,
  roomsCount: 1,
  selectedRoomId: null as string | null,
  selectedRoomSlug: null as string | null,
  selectedServiceIds: [] as string[],
  paymentMethod: "pay_at_hotel" as PaymentMethod,
  guest: {
    full_name: "",
    email: "",
    phone: "",
    country: "",
    special_requests: "",
  },
});

export const useBookingStore = create<BookingDraftState>()(
  persist(
    (set) => ({
      ...initialDraft(),
      setDates: (checkIn, checkOut) => set({ checkIn, checkOut }),
      setGuests: (adults, children, roomsCount) =>
        set({ adults, children, roomsCount }),
      selectRoom: (selectedRoomId, selectedRoomSlug) =>
        set({ selectedRoomId, selectedRoomSlug }),
      toggleService: (serviceId) =>
        set((state) => ({
          selectedServiceIds: state.selectedServiceIds.includes(serviceId)
            ? state.selectedServiceIds.filter((id) => id !== serviceId)
            : [...state.selectedServiceIds, serviceId],
        })),
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      setGuest: (guest) =>
        set((state) => ({ guest: { ...state.guest, ...guest } })),
      resetDraft: () => set(initialDraft()),
    }),
    {
      name: "aurelia-booking-draft",
    }
  )
);
