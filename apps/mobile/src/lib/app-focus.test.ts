import { focusManager } from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

import { startFocusWatch } from "./app-focus";

describe("startFocusWatch", () => {
  it("follows the app moving between background and foreground", () => {
    let emit: (status: AppStateStatus) => void = () => undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
      emit = listener as (status: AppStateStatus) => void;
      return { remove };
    });

    const stop = startFocusWatch();
    emit("background");
    expect(focusManager.isFocused()).toBe(false);
    emit("active");
    expect(focusManager.isFocused()).toBe(true);

    stop();
    expect(remove).toHaveBeenCalled();
  });
});
