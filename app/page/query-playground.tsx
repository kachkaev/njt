"use client";

import * as React from "react";

import { cn } from "../shared/cn";
import { AvailableDestinations } from "./available-destinations";
import { Example } from "./example";
import { exampleDestinations, examplePackages } from "./example-packages";
import { H2 } from "./h2";
import { InputForm } from "./input-form";

export function QueryPlayground() {
  const [inputText, setInputText] = React.useState("");
  const [examplePackage, setExamplePackage] = React.useState(
    examplePackages[0],
  );

  function handleExampleClick(text: string): void {
    // Changing the text twice makes InputForm refocus and scroll into view even
    // if the same example is clicked again
    setInputText(" ");
    setTimeout(() => {
      setInputText(text);
    }, 0);
  }

  function handleSelectedDestinationChange(destination: string): void {
    setInputText((currentInputText) => {
      const currentPackage = currentInputText.trim().split(" ", 1)[0];

      return `${(currentPackage ?? "") || examplePackage.name} ${destination}`;
    });
  }

  return (
    <>
      <InputForm text={inputText} onTextChange={setInputText} />

      <H2>Available destinations</H2>
      <AvailableDestinations
        selectedDestination={inputText.trim().split(" ", 2)[1]}
        onSelectedDestinationChange={handleSelectedDestinationChange}
      />

      <H2>Examples</H2>
      <div>
        {examplePackages.map((currentExamplePackage) => (
          <div
            key={currentExamplePackage.name}
            className={cn(
              "mr-2 inline-block cursor-default",
              currentExamplePackage.name !== examplePackage.name &&
                "cursor-pointer border-b border-dotted border-foreground/40",
            )}
            onClick={() => {
              setExamplePackage(currentExamplePackage);
            }}
          >
            {currentExamplePackage.name}
          </div>
        ))}
      </div>
      {exampleDestinations.map(({ keyword, remark }) => (
        <Example
          key={keyword}
          to={`${examplePackage.name} ${keyword}`.trim()}
          remark={remark}
          url={examplePackage.urlByDestination[keyword]}
          onToClick={handleExampleClick}
        />
      ))}
    </>
  );
}
