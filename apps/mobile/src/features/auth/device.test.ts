import * as Device from "expo-device";

import { deviceName } from "./device";

const mutable = Device as { deviceName: string | null; modelName: string | null };

afterEach(() => {
  mutable.deviceName = "Test phone";
  mutable.modelName = "Test";
});

describe("deviceName", () => {
  it("cuts a long name to the 80 characters the server accepts", () => {
    mutable.deviceName = "x".repeat(120);
    expect(deviceName()).toHaveLength(80);
  });

  it("falls back to the model, and to null when both are blank", () => {
    mutable.deviceName = null;
    expect(deviceName()).toBe("Test");
    mutable.modelName = "  ";
    expect(deviceName()).toBeNull();
  });
});
