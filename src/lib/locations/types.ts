export type LocationType = "gps" | "selected";

export type Municipality = {
  id: string;
  name: string;
  district: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  population?: number;
};

export type District = {
  name: string;
  municipalities: Municipality[];
};

export type CountryCatalog = {
  code: string;
  name: string;
  districts: District[];
};

export type StructuredRunLocation = {
  locationType: LocationType;
  country: string;
  district: string;
  municipality: string;
  latitude: number;
  longitude: number;
  locationName: string;
};

export type GeoFailureCode =
  | "denied"
  | "unavailable"
  | "timeout"
  | "unsupported";
