import { browser, ElementFinder, ProtractorExpectedConditions } from "protractor";
import { protractor } from "protractor/built/ptor";
import { ElementHandle, Locator, Page, expect } from "@playwright/test";

import { fixture } from "../hooks/Pagefixture";
import JR_Objects from "../Locater/Delegate_Access";
import AWMObjects from "../Locater/AWMObjects";
import * as AWM_testdata from "../../main/testdata/AWM_testdata.json";
import * as sql from "../../main/database/database"
import { getPassword } from "../../main/testdata/credentials";


let clickCount:number = 0;

export class common_methods {
    page: Page;
   
    constructor(page: Page) {
        this.page = page;
    }

    static ec: ProtractorExpectedConditions = protractor.ExpectedConditions;
    static timeOut = 10000;
 
    /**
     * @description This function is used to do the click action
     * @param element - The element on whick click action to be performed
     */

    static async click(element: Locator ) {
        await element.isEnabled()
        await element.click();
    }
    /**
     * @description This function will append the text
     * @param element Pass the element locator
     * @param testData Data to be typed on the element
     */
    static async type(element: Locator, testData: string) {
        await element.isEnabled()
        await element.fill(testData);
    }


    /**
    * @description This function will clear the existing value and then type the data
    * @param element Pass the element locator
    * @param testData Data to be typed on the element
    */

   static async clearAndType(element: ElementFinder, testData: string) {
        await this.visibilityOf(element);
        await element.clear()
        await element.sendKeys(testData);
    }

    static async assertText(element: ElementFinder, expectedText: string) {
        await this.visibilityOf(element);
        let actualText = await element.getText();
        expect(actualText.trim()).toBe(expectedText);
    }

    static async visibilityOf(element: ElementFinder) {
        await browser.wait(this.ec.visibilityOf(element), this.timeOut,
            "Element is not visible");
    }

    static async inVisibilityOf(element: ElementFinder) {
        await browser.wait(this.ec.invisibilityOf(element), this.timeOut,
            "Element is still visible");
    }
    static async assertTrue(element: ElementFinder) {
        await this.visibilityOf(element);
        expect(await element.isDisplayed()).toBe(true);
    }

    static async assertFalse(element: ElementFinder) {
        await this.visibilityOf(element);
        expect(await element.isDisplayed()).toBe(false);
    }

    static async acceptAlert() {
        await browser.wait(this.ec.alertIsPresent(), this.timeOut, "Alert is not present");
        await (await browser.switchTo().alert()).accept();
    }

    static async dismissAlert() {
        await this.waitForAlert();
        await (await browser.switchTo().alert()).dismiss();
    }

    static async waitForAlert() {
        await browser.wait(this.ec.alertIsPresent(), this.timeOut, "Alert is not present");
    }

    static async tyepInAlert(data: string) {
        await this.waitForAlert();
        await (await browser.switchTo().alert()).sendKeys(data);
    }
    static async getTextFromAlert(): Promise<string> {
        await this.waitForAlert();
        let alertText = await (await browser.switchTo().alert()).getText();
        return alertText;
    }

    public async switchToFrame(frameNumber: number) {
        await browser.switchTo().frame(frameNumber);
    }


    static async typeAndTab(element: ElementFinder, testData: string) {
        await this.visibilityOf(element);
        await element.clear();
        await element.sendKeys(testData, protractor.Key.TAB)
    }

    static async typeAndEnter(element: ElementFinder, testData: string) {
        let capabilities = await browser.getCapabilities()
        let platform = capabilities.get('platform');
        await this.visibilityOf(element);
        await element.clear();
        if (platform === "Mac OS X") {
            await element.sendKeys(testData, protractor.Key.RETURN)
        } else {
            await element.sendKeys(testData, protractor.Key.ENTER)
        }
    }
    static async OnButtonclick(locator: string ) {
        const element=await fixture.page.locator(locator);
        await element.isEnabled()
        await element.click();
        clickCount++;
        console.log("Total number of Button clicks: " + clickCount);
    }

    static async mouseHoverAndClick(element: ElementFinder) {
        await browser.actions()
            .mouseMove(await element.getWebElement())
            .click()
            .perform();

    }
    static async moveToElement(element: ElementFinder) {
        await browser.actions()
            .mouseMove(await element.getWebElement())
            .perform();
    }
    async selectByIndex(locator: string, index: number) {
        const dropdown = await this.page.locator(locator);
        await dropdown.click();
        await this.page.waitForSelector('.mat-option');
        const options = await this.page.$$('.mat-option');
        if (index >= 0 && index < options.length) {

            const selectedOption = options[index];
            const selectedOptionText = await selectedOption.innerText();
            await selectedOption.click();
            console.log(`Selected option: ${selectedOptionText}`);

        }
    }

    async selectByText(locator: string, Text: string) {
        const dropdown = this.page.locator(locator);
        await dropdown.waitFor({ state: 'visible' });
        await dropdown.click();
        await this.page.fill(locator, Text);
        const optionSelector = `.mat-option:has-text("${Text}")`;
        await this.page.waitForSelector(optionSelector);
        const options = await this.page.$$(optionSelector);
        for (const option of options) {
            const optionText = await option.innerText();
            if (optionText.includes(Text)) {
                const selectedOptionText = await option.innerText();
                await option.click();
                console.log(`Selected option: ${selectedOptionText}`);
                return;
            }
        }

        console.error(`No option with partial text "${Text}" found in the dropdown.`);
    }

    async selectRandomOption(locator: string) {
        const dropdown = await this.page.locator(locator);
        await dropdown.click();
        await this.page.waitForSelector('.mat-option');
        const options = await this.page.$$('.mat-option');

        if (options.length > 0) {
            const randomIndex = Math.floor(Math.random() * options.length);
            const selectedOption = options[randomIndex];
            const selectedOptionText = await selectedOption.innerText();
            await selectedOption.click();
            console.log(`Selected option: ${selectedOptionText}`);

        }
    }
    async getText(locator: string): Promise<string | null> {
        await this.page.waitForSelector(locator);
        const element = await this.page.$(locator);
        const textContent = await element?.textContent();
        return textContent || null;
    }


// Added thilagavathi

    public static async ChooseOption(){
        const options = await fixture.page.$$('//mat-option');
        if (options.length > 0) {
            const randomIndex = Math.floor(Math.random() * options.length);
            const selectedOptionText = await options[randomIndex].innerText();
            console.log(" Selected Option: " + selectedOptionText);
            await options[randomIndex].click();
            await fixture.page.waitForTimeout(1000);
        }
        
    }

    public static async DocChooseOption(){
        const options = await fixture.page.$$('//span[@title="View"]');
        if (options.length > 0) {
            const randomIndex = Math.floor(Math.random() * options.length);
            const selectedOptionText = await options[randomIndex].innerText();
            console.log(" Selected Option: " + selectedOptionText);
            await options[randomIndex].click();
            await fixture.page.waitForTimeout(1000);
        }
        
    }




    public static async doc1_Details_Print() {
        await fixture.page.waitForTimeout(3000); // Equivalent to Thread.sleep(3000) in Java
        const Doc1_Text = await fixture.page.$$("//div/div[1]/table/tbody/tr[1]/td");
        if (Doc1_Text.length > 0) {
            const randnMumber = Math.floor(Math.random() * Doc1_Text.length);
            console.log(randnMumber);
            for (let i = 0; i < Doc1_Text.length; i++) {
                // await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
                const textElement = await Doc1_Text[i].innerText();
                console.log(`* ${textElement}\n`);
            }
        }

    }
    public static async Job_Print() {
        await fixture.page.waitForTimeout(3000);
        const Doc1_Text2 = await fixture.page.$$("//mat-option[@role='option']");
        if (Doc1_Text2.length > 0) {
            const randnMumber = Math.floor(Math.random() * Doc1_Text2.length);
            console.log(randnMumber);
            for (let i = 0; i < Doc1_Text2.length; i++) {
                // await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
                const textElement = await Doc1_Text2[i].innerText();
                console.log(`* ${textElement}\n`);
        }
    }


}


    public static async field_Print() {
        await fixture.page.waitForTimeout(3000); 
        const Doc1_Text1= await fixture.page.$$("//kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr/td");
        if (Doc1_Text1.length > 0) {
            const randnMumber = Math.floor(Math.random() * Doc1_Text1.length);
            console.log(randnMumber);
            for (let i = 0; i < Doc1_Text1.length; i++) {
                //  await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
                 const textElement = await Doc1_Text1[i].innerText();
                 console.log(`* ${textElement}\n`);
             }
        }
    }
    public static async Filter_Print() {
        await fixture.page.waitForTimeout(3000);
    const Filter = await fixture.page.$$("//div/kendo-grid-list/div/div[1]/table/tbody/tr[1]/td");
    if (Filter.length > 0) {
        const randnMumber = Math.floor(Math.random() * Filter.length);
        console.log(randnMumber);

        for (let i = 0; i < Filter.length; i++) {
            // await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
            const textElement = await Filter[i].innerText();
            console.log(`* ${textElement}\n`);
        }
    }
    }

    public static async doc2_Details_Print() {
        await fixture.page.waitForTimeout(3000);
    const details = await fixture.page.$$("//table/tbody/tr[2]/td[2]/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr");
    if (details.length > 0) {
        const randnMumber = Math.floor(Math.random() * details.length);
        console.log(randnMumber);

        for (let i = 0; i < details.length; i++) {
            // await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
            const textElement = await details[i].innerText();
            console.log(`* ${textElement}\n`);
        }
    }
}



public static async Details_Print() {
    await fixture.page.waitForTimeout(3000);
const details = await fixture.page.$$("//div/div[3]/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr/td");
if (details.length > 0) {
    const randnMumber = Math.floor(Math.random() * details.length);
    console.log(randnMumber);

    for (let i = 0; i < details.length; i++) {
        // await fixture.page.waitForTimeout(1000); // Equivalent to Thread.sleep(1000) in Java
        const textElement = await details[i].innerText();
        console.log(`* ${textElement}\n`);
    }
}
}



public static async Print_values_workflow() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-expansion-panel/div/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}

public static async Print_values() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//kendo-grid-list/div/div[1]/table/tbody/tr[1]/td')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}



public static async Print_Standard_access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('(//div[@aria-label="Data table"])[4]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}


public static async Search_values_print() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}


public static async Add_Delivery_Details_print() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-tab-body[3]/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}

public static async Warehouse_Code_print() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//div[2]/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}



public static async Histroy_print() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-expansion-panel/div/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}

public static async Statutory_Details_print() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-tab-body[2]/div/div[2]/div/div[1]/div[2]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}

public static async Statutory_Details_print1() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-tab-body[2]/div/div[2]/div/div[2]/div[2]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}

public static async Statutory_Details_print2() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-tab-body[2]/div/div[2]/div/div[3]/div[2]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})
}


    public static async getValue_Choose(data: string){
        const listofValues: ElementHandle<Element>[] =await fixture.page.$$('//mat-option'); 
        for (const webElement of listofValues) {
            await fixture.page.waitForTimeout(3000); // Equivalent to Thread.sleep(3000) in Java
            const text = await webElement.innerText();
            console.log("List of Sub Risk is = " + text);
            await fixture.page.waitForTimeout(2000); // Equivalent to Thread.sleep(2000) in Java
            if (text.includes(data)) {
                console.log("Selected Sub Risk is :" + text);
                await webElement.click();
                break;
            } else {
                console.log("Above Mentioned Sub Risk is not " + data);
            }
        }
    }
    
    
// public static async RandomInputFromOption(){
//     async function RandomText(String: selectedOptionText): string {
//     const options1 = await fixture.page.$$('//div[2]/div/div/div/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr/td[2]');
//     if (options1.length > 0) {
//         const randomIndex = Math.floor(Math.random() * options1.length);
//         console.log(" List of Option count: " + options1.length);
//         const selectedOptionText = await options1[randomIndex].innerText();
//         console.log(" Selected Option: " + selectedOptionText);
//         await fixture.page.waitForTimeout(1000);
//         return selectedOptionText;
//     }
//  const textRandom=RandomText()
// } }

    public static RandomLetter(){
        function generateRandomLetters(count: number): string {
            let result = '';
            for (let i = 0; i < count; i++) {
                const randomCharCode = 'a'.charCodeAt(0) + Math.floor(Math.random() * 26);
                const randomLetter = String.fromCharCode(randomCharCode);
                result += randomLetter;
            }
            return result;
        }
        const numberOfLetters = 10; // Change this to the number of letters you want
        const randomLetters = generateRandomLetters(numberOfLetters);
        console.log(randomLetters); // Output: e.g., "abcde" or "xyz"
        return randomLetters;
    }

// public static async submit_Btn_Check(){
    // const submit_Disabled=await fixture.page.$$(PageObjects.Mandatory_fields.submit_Disabled)
//     if(submit_Disabled.length>0){
// console.log("submit button is Disabled")
//     }else{
//         await fixture.page.click(PageObjects.planning.Submit);
//         console.log("submit button is enabled")
//     }
// }

public static async getListTexts() {
    const options = await fixture.page.$$('//mat-option');
    console.log("Number of Options:", options.length);
    for (const option of options) {
        const text = await option.textContent();
        console.log("*", text);
    }
}

public static async getListTexts1() {
    const options = await fixture.page.$$('//kendo-grid-list/div/div[1]/table/tbody/tr');
    console.log("Number of Options:", options.length);
    // for (const option of options) {
    //     const text = await option.textContent();
    //     console.log("*", text);
    // }
}


public static async getListTexts2() {
    const options = await fixture.page.$$('//mat-tab-body[3]/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr');
    console.log("Number of Options:", options.length);
}


public static async loop_print() {
    const xpath = '//mat-tab-body//div//p'; 
const words = await fixture.page.evaluate((xpath: string) => {
    const elements = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    const wordList: string[] = [];
    for (let i = 0; i < elements.snapshotLength; i++) {
        const text = elements.snapshotItem(i)?.textContent || '';
        const textWords = text.split(' ');
        wordList.push(...textWords);
    }
    return wordList;
}, xpath);
words.forEach(word => console.log(word));

}



public static async uploadFile(selector: string, filePath: string) {
    const element = await fixture.page.$(selector);
    if (element) {
        await element.setInputFiles(filePath);

        console.error(`Element with selector '${selector}' is available`);
    } else {
        console.error(`Element with selector '${selector}' not found`);
    }
}


public static async Print_Filter_type() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//kendo-grid-list/div/div[1]/table/tbody/tr[1]/td')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})

await fixture.page.waitForTimeout(3000);
    const row1 = fixture.page.locator('//kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts1 = await row1.locator(':scope').allInnerTexts()
    await rowTexts1.forEach((text: any) => {
       console.log(text)
    })

}

public static async Print_history() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-expansion-panel/div/div/kendo-grid/div/div/div/table/thead/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})

await fixture.page.waitForTimeout(3000);
    const row1 = fixture.page.locator('//mat-expansion-panel/div/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts1 = await row1.locator(':scope').allInnerTexts()
    await rowTexts1.forEach((text: any) => {
       console.log(text)
})

}

public static async Print_new_Access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//acs-actiondetails/kendo-grid/div/div/div/table/thead/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})

await fixture.page.waitForTimeout(3000);
    const row1 = fixture.page.locator('//acs-actiondetails/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts1 = await row1.locator(':scope').allInnerTexts()
    await rowTexts1.forEach((text: any) => {
       console.log(text)
})

}

public static async Print_Request_details() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//mat-tab-body/div/kendo-grid/div/div/div/table/thead/tr')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})

await fixture.page.waitForTimeout(3000);
    const row1 = fixture.page.locator('//mat-tab-body/div/kendo-grid/div/kendo-grid-list/div/div[1]/table/tbody/tr')
    const rowTexts1 = await row1.locator(':scope').allInnerTexts()
    await rowTexts1.forEach((text: any) => {
       console.log(text)
})

}


public static async Details_print2() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//acs-uapdocview/div[3]/div[1]/div/div/div')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
       console.log(text)
})

}


public static async Print_Clone_from_user_access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//app-acsuapcloninguser/div[2]/div[1]/div[1]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}

public static async Print_Clone_To_user_access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//app-acsuapcloninguser/div[2]/div[1]/div[2]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}



public static async Print_transfer_from_user_access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//app-acscreateuseraccesstransfer/div[2]/div[1]/div[1]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}

public static async Print_transfer_to_user_access() {
    await fixture.page.waitForTimeout(3000);
    const row = fixture.page.locator('//app-acscreateuseraccesstransfer/div[2]/div[1]/div[2]')
    const rowTexts = await row.locator(':scope').allInnerTexts()
    await rowTexts.forEach((text: any) => {
        console.log(text)
})
}



/* Access Extend START */

public static async getdocumentDSCodeOfAER() {
    // To Get Newly created PVC document No
    // const accessExtend_documentNo = "SELECT top 1 TDF_Document_Reference_No FROM WFM.WFM_T_Document_Flow where TDF_Document_Reference_No LIKE 'LE/%/AER/%' AND TDF_ISActive='Y' order by TDF_Inserted_On DESC";
    // const AER_documentNo = await sql.executeQuery('AWM', accessExtend_documentNo);
    // const TDF_Document_Reference_No = await AER_documentNo.recordset[0].TDF_Document_Reference_No;

    // console.log('AER document number: ' + TDF_Document_Reference_No)
    
    // To Get Newly created AER document No
    const DS_Code = "select top 1 HAR_DS_Code from acs.ACS_H_Access_Request where HAR_AR_Code like 'LE/%/AER/%' order by HAR_Inserted_On desc";
    const AERDocDscode = await sql.executeQuery('AWM', DS_Code);
    const AERDoc_Dscode = await AERDocDscode.recordset[0].HAR_DS_Code;

    console.log('AER Document DSCode: ' + AERDoc_Dscode)

    return AERDoc_Dscode
}

public static async getApproverLogin() {
    try {
        // To Get Newly created NRT document No
        const workflow_documentNo = "select top 1 HAR_AR_Code from acs.ACS_H_Access_Request where HAR_AR_Code like 'LE/%/AER/%' order by HAR_Inserted_On desc";
        const workflowdocumentNo = await sql.executeQuery('AWM', workflow_documentNo);
        const TDF_Document_Reference_No = await workflowdocumentNo.recordset[0].HAR_AR_Code;
        console.log('Newly Created AER document number : ' + TDF_Document_Reference_No)

        // To Get Approver Login for Newly created PVC
        const approver_name = "SELECT MUSER_Login_Name FROM WFM.WFM_T_Document_Flow INNER JOIN acs.ACS_M_Users ON MUSER_USER_ID=TDF_RECEIVER_UID inner join eip40awm.acs.ACS_L_User_Default_Company on MUSER_Reference_ID= LUDC_User_Reference_ID and MUSER_Company_Code= LUDC_Default_Company_Code WHERE TDF_Document_Reference_No = '" + TDF_Document_Reference_No + "' and TDF_ISActive = 'Y' and LUDC_Default_Company_Code = 1 and MUSER_Company_Code = 1";
        const approvername = await sql.executeQuery('AWM', approver_name)
        const ApproverLogin = await approvername.recordset[0].MUSER_Login_Name;
        console.log('Approve User to Login : ' + ApproverLogin)
        
        await fixture.page.waitForTimeout(2000);
        await fixture.page.click(AWMObjects.login_page.Otheruser)
        await fixture.page.fill(AWMObjects.login_page.username, ApproverLogin)
        await fixture.page.waitForTimeout(3000);
        await fixture.page.fill(AWMObjects.login_page.password, getPassword())
        await fixture.page.click(AWMObjects.login_page.Login)
        await fixture.page.waitForTimeout(5000);
    } catch (error) {
        console.log(' Database not able to connect some error occurred ')
    }
}

public static async getNewlyCreatedAERDocNo() {
    // To Get Newly created AER document No
    const accessExtend_documentNo = "select top 1 HAR_AR_Code from acs.ACS_H_Access_Request where HAR_AR_Code like 'LE/%/AER/%' order by HAR_Inserted_On desc";
    const accessExtenddocumentNo = await sql.executeQuery('AWM', accessExtend_documentNo);
    const TDF_Document_Reference_No = await accessExtenddocumentNo.recordset[0].HAR_AR_Code;

    console.log('Newly Created AER Document Number: ' + TDF_Document_Reference_No)

    return TDF_Document_Reference_No
}
/* Access Extend END */

}

export class TestContext {
    public HRDOC_FRDTDOPT_Request_No: string | null = null;
}

export const testContext = new TestContext();